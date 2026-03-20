from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============ Models ============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SessionData(BaseModel):
    session_id: str

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    project_id: str = Field(default_factory=lambda: f"proj_{uuid.uuid4().hex[:12]}")
    project_type: str  # biochar, varri, agroforestry, biodigester
    farmer_name: str
    farmer_phone: Optional[str] = None
    farmer_picture: Optional[str] = None
    land_area: float  # in acres
    status: str  # active, completed, pending, cancelled
    season: str  # kharif, rabi, both
    state: str
    district: str
    sub_district: str
    village: str
    lat: float
    lng: float
    polygon_coords: Optional[List[List[float]]] = None
    images: List[str] = []
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    project_type: str
    farmer_name: str
    farmer_phone: Optional[str] = None
    farmer_picture: Optional[str] = None
    land_area: float
    status: str = "pending"
    season: str
    state: str
    district: str
    sub_district: str
    village: str
    lat: float
    lng: float
    polygon_coords: Optional[List[List[float]]] = None
    images: List[str] = []
    metadata: Dict[str, Any] = {}

class AggregatedStats(BaseModel):
    total_projects: int
    total_land_area: float
    farmer_count: int
    active_projects: int
    completed_projects: int
    pending_projects: int
    by_project_type: Dict[str, int]

# ============ Auth Helper ============

async def get_current_user(request: Request) -> User:
    """Get current user from session token in cookie or Authorization header"""
    session_token = request.cookies.get("session_token")
    
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

async def get_optional_user(request: Request) -> Optional[User]:
    """Get current user if authenticated, else None"""
    try:
        return await get_current_user(request)
    except HTTPException:
        return None

# ============ Auth Endpoints ============

@api_router.post("/auth/session")
async def exchange_session(data: SessionData, response: Response):
    """Exchange session_id from Emergent Auth for session_token"""
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    try:
        async with httpx.AsyncClient() as client_http:
            resp = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": data.session_id},
                timeout=10.0
            )
            
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            auth_data = resp.json()
    except httpx.RequestError as e:
        logger.error(f"Auth request failed: {e}")
        raise HTTPException(status_code=500, detail="Authentication service unavailable")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    session_token = auth_data.get("session_token")
    
    # Check if user exists
    existing_user = await db.users.find_one(
        {"email": auth_data["email"]},
        {"_id": 0}
    )
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": auth_data.get("name", existing_user.get("name")),
                "picture": auth_data.get("picture", existing_user.get("picture"))
            }}
        )
    else:
        # Create new user
        await db.users.insert_one({
            "user_id": user_id,
            "email": auth_data["email"],
            "name": auth_data.get("name", ""),
            "picture": auth_data.get("picture", ""),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Create session
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user_doc

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    """Get current authenticated user"""
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# ============ Project Endpoints ============

@api_router.get("/projects", response_model=List[Dict])
async def get_projects(
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    status: Optional[str] = None,
    state: Optional[str] = None,
    district: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get all projects with optional filters"""
    query = {}
    if project_type:
        query["project_type"] = project_type
    if season:
        query["season"] = season
    if status:
        query["status"] = status
    if state:
        query["state"] = state
    if district:
        query["district"] = district
    
    projects = await db.projects.find(query, {"_id": 0}).to_list(1000)
    return projects

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str, user: User = Depends(get_current_user)):
    """Get a single project by ID"""
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@api_router.post("/projects", response_model=Dict)
async def create_project(project: ProjectCreate, user: User = Depends(get_current_user)):
    """Create a new project"""
    project_obj = Project(**project.model_dump())
    doc = project_obj.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    doc["updated_at"] = doc["updated_at"].isoformat()
    
    await db.projects.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/projects/{project_id}")
async def update_project(project_id: str, updates: Dict, user: User = Depends(get_current_user)):
    """Update a project"""
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.projects.update_one(
        {"project_id": project_id},
        {"$set": updates}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    return project

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: User = Depends(get_current_user)):
    """Delete a project"""
    result = await db.projects.delete_one({"project_id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted successfully"}

# ============ Aggregation Endpoints ============

@api_router.get("/stats/overview")
async def get_overview_stats(user: User = Depends(get_current_user)):
    """Get overall statistics for dashboard"""
    pipeline = [
        {
            "$group": {
                "_id": None,
                "total_projects": {"$sum": 1},
                "total_land_area": {"$sum": "$land_area"},
                "unique_farmers": {"$addToSet": "$farmer_name"}
            }
        }
    ]
    
    result = await db.projects.aggregate(pipeline).to_list(1)
    
    if not result:
        return {
            "total_projects": 0,
            "total_land_area": 0,
            "farmer_count": 0,
            "by_project_type": {},
            "by_status": {}
        }
    
    # Get counts by project type
    type_pipeline = [
        {"$group": {"_id": "$project_type", "count": {"$sum": 1}}}
    ]
    type_result = await db.projects.aggregate(type_pipeline).to_list(10)
    by_type = {r["_id"]: r["count"] for r in type_result if r["_id"]}
    
    # Get counts by status
    status_pipeline = [
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    status_result = await db.projects.aggregate(status_pipeline).to_list(10)
    by_status = {r["_id"]: r["count"] for r in status_result if r["_id"]}
    
    return {
        "total_projects": result[0]["total_projects"],
        "total_land_area": round(result[0]["total_land_area"], 2),
        "farmer_count": len(result[0]["unique_farmers"]),
        "by_project_type": by_type,
        "by_status": by_status
    }

@api_router.get("/stats/by-state")
async def get_stats_by_state(
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get aggregated stats by state"""
    match_stage = {}
    if project_type:
        match_stage["project_type"] = project_type
    if season:
        match_stage["season"] = season
    
    pipeline = []
    if match_stage:
        pipeline.append({"$match": match_stage})
    
    pipeline.extend([
        {
            "$group": {
                "_id": "$state",
                "total_projects": {"$sum": 1},
                "total_land_area": {"$sum": "$land_area"},
                "unique_farmers": {"$addToSet": "$farmer_name"},
                "active": {"$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}},
                "completed": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}},
                "center_lat": {"$avg": "$lat"},
                "center_lng": {"$avg": "$lng"}
            }
        },
        {
            "$project": {
                "_id": 0,
                "state": "$_id",
                "total_projects": 1,
                "total_land_area": {"$round": ["$total_land_area", 2]},
                "farmer_count": {"$size": "$unique_farmers"},
                "active": 1,
                "completed": 1,
                "center_lat": 1,
                "center_lng": 1
            }
        }
    ])
    
    result = await db.projects.aggregate(pipeline).to_list(100)
    return result

@api_router.get("/stats/by-district/{state}")
async def get_stats_by_district(
    state: str,
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get aggregated stats by district for a state"""
    match_stage = {"state": state}
    if project_type:
        match_stage["project_type"] = project_type
    if season:
        match_stage["season"] = season
    
    pipeline = [
        {"$match": match_stage},
        {
            "$group": {
                "_id": "$district",
                "total_projects": {"$sum": 1},
                "total_land_area": {"$sum": "$land_area"},
                "unique_farmers": {"$addToSet": "$farmer_name"},
                "active": {"$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}},
                "completed": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}},
                "center_lat": {"$avg": "$lat"},
                "center_lng": {"$avg": "$lng"}
            }
        },
        {
            "$project": {
                "_id": 0,
                "district": "$_id",
                "total_projects": 1,
                "total_land_area": {"$round": ["$total_land_area", 2]},
                "farmer_count": {"$size": "$unique_farmers"},
                "active": 1,
                "completed": 1,
                "center_lat": 1,
                "center_lng": 1
            }
        }
    ]
    
    result = await db.projects.aggregate(pipeline).to_list(100)
    return result

@api_router.get("/stats/by-subdistrict/{state}/{district}")
async def get_stats_by_subdistrict(
    state: str,
    district: str,
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get aggregated stats by sub-district"""
    match_stage = {"state": state, "district": district}
    if project_type:
        match_stage["project_type"] = project_type
    if season:
        match_stage["season"] = season
    
    pipeline = [
        {"$match": match_stage},
        {
            "$group": {
                "_id": "$sub_district",
                "total_projects": {"$sum": 1},
                "total_land_area": {"$sum": "$land_area"},
                "unique_farmers": {"$addToSet": "$farmer_name"},
                "active": {"$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}},
                "completed": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}},
                "center_lat": {"$avg": "$lat"},
                "center_lng": {"$avg": "$lng"}
            }
        },
        {
            "$project": {
                "_id": 0,
                "sub_district": "$_id",
                "total_projects": 1,
                "total_land_area": {"$round": ["$total_land_area", 2]},
                "farmer_count": {"$size": "$unique_farmers"},
                "active": 1,
                "completed": 1,
                "center_lat": 1,
                "center_lng": 1
            }
        }
    ]
    
    result = await db.projects.aggregate(pipeline).to_list(100)
    return result

@api_router.get("/stats/by-village/{state}/{district}/{sub_district}")
async def get_stats_by_village(
    state: str,
    district: str,
    sub_district: str,
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get aggregated stats by village"""
    match_stage = {"state": state, "district": district, "sub_district": sub_district}
    if project_type:
        match_stage["project_type"] = project_type
    if season:
        match_stage["season"] = season
    
    pipeline = [
        {"$match": match_stage},
        {
            "$group": {
                "_id": "$village",
                "total_projects": {"$sum": 1},
                "total_land_area": {"$sum": "$land_area"},
                "unique_farmers": {"$addToSet": "$farmer_name"},
                "active": {"$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}},
                "completed": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}},
                "center_lat": {"$avg": "$lat"},
                "center_lng": {"$avg": "$lng"}
            }
        },
        {
            "$project": {
                "_id": 0,
                "village": "$_id",
                "total_projects": 1,
                "total_land_area": {"$round": ["$total_land_area", 2]},
                "farmer_count": {"$size": "$unique_farmers"},
                "active": 1,
                "completed": 1,
                "center_lat": 1,
                "center_lng": 1
            }
        }
    ]
    
    result = await db.projects.aggregate(pipeline).to_list(100)
    return result

@api_router.get("/projects/by-village/{state}/{district}/{sub_district}/{village}")
async def get_projects_by_village(
    state: str,
    district: str,
    sub_district: str,
    village: str,
    project_type: Optional[str] = None,
    season: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get all projects for a specific village"""
    query = {
        "state": state,
        "district": district,
        "sub_district": sub_district,
        "village": village
    }
    if project_type:
        query["project_type"] = project_type
    if season:
        query["season"] = season
    
    projects = await db.projects.find(query, {"_id": 0}).to_list(100)
    return projects

# ============ Search Endpoint ============

@api_router.get("/search")
async def search_locations(
    q: str,
    user: User = Depends(get_current_user)
):
    """Search for states, districts, villages"""
    regex = {"$regex": q, "$options": "i"}
    
    # Search states
    states = await db.projects.distinct("state", {"state": regex})
    
    # Search districts
    districts_raw = await db.projects.find(
        {"district": regex},
        {"_id": 0, "state": 1, "district": 1}
    ).to_list(10)
    districts = list({f"{d['state']}|{d['district']}" for d in districts_raw})
    
    # Search villages
    villages_raw = await db.projects.find(
        {"village": regex},
        {"_id": 0, "state": 1, "district": 1, "sub_district": 1, "village": 1, "lat": 1, "lng": 1}
    ).to_list(10)
    
    results = []
    for s in states[:5]:
        results.append({"type": "state", "name": s, "state": s})
    for d in districts[:5]:
        parts = d.split("|")
        results.append({"type": "district", "name": parts[1], "state": parts[0], "district": parts[1]})
    for v in villages_raw[:5]:
        results.append({
            "type": "village",
            "name": v["village"],
            "state": v["state"],
            "district": v["district"],
            "sub_district": v["sub_district"],
            "village": v["village"],
            "lat": v["lat"],
            "lng": v["lng"]
        })
    
    return results

# ============ Seed Data Endpoint ============

@api_router.post("/seed-data")
async def seed_sample_data(user: User = Depends(get_current_user)):
    """Seed sample project data for demonstration"""
    # Clear existing projects
    await db.projects.delete_many({})
    
    # Sample data for Indian states
    sample_projects = [
        # Andhra Pradesh
        {"project_type": "biochar", "farmer_name": "Ramesh Kumar", "farmer_phone": "9876543210", "land_area": 5.5, "status": "active", "season": "kharif", "state": "Andhra Pradesh", "district": "Guntur", "sub_district": "Tenali", "village": "Kolluru", "lat": 16.2426, "lng": 80.6400, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Lakshmi Devi", "farmer_phone": "9876543211", "land_area": 3.2, "status": "completed", "season": "rabi", "state": "Andhra Pradesh", "district": "Guntur", "sub_district": "Tenali", "village": "Duggirala", "lat": 16.3200, "lng": 80.5800, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Venkat Rao", "farmer_phone": "9876543212", "land_area": 8.0, "status": "active", "season": "both", "state": "Andhra Pradesh", "district": "Krishna", "sub_district": "Vijayawada", "village": "Kanchikacharla", "lat": 16.5062, "lng": 80.6480, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Suresh Reddy", "farmer_phone": "9876543213", "land_area": 4.5, "status": "pending", "season": "kharif", "state": "Andhra Pradesh", "district": "Krishna", "sub_district": "Vijayawada", "village": "Gudivada", "lat": 16.4356, "lng": 81.1021, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        
        # Telangana
        {"project_type": "biochar", "farmer_name": "Raju Naidu", "farmer_phone": "9876543214", "land_area": 6.0, "status": "active", "season": "rabi", "state": "Telangana", "district": "Warangal", "sub_district": "Hanamkonda", "village": "Elkathurthi", "lat": 17.9689, "lng": 79.5941, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Padma Rani", "farmer_phone": "9876543215", "land_area": 4.8, "status": "completed", "season": "kharif", "state": "Telangana", "district": "Warangal", "sub_district": "Hanamkonda", "village": "Kazipet", "lat": 17.9550, "lng": 79.5480, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Krishna Murthy", "farmer_phone": "9876543216", "land_area": 7.5, "status": "active", "season": "both", "state": "Telangana", "district": "Karimnagar", "sub_district": "Huzurabad", "village": "Jammikunta", "lat": 18.2880, "lng": 79.4680, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Anjali Kumari", "farmer_phone": "9876543217", "land_area": 3.0, "status": "pending", "season": "rabi", "state": "Telangana", "district": "Karimnagar", "sub_district": "Huzurabad", "village": "Saidapur", "lat": 18.3200, "lng": 79.4100, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        
        # Karnataka
        {"project_type": "biochar", "farmer_name": "Manjunath Gowda", "farmer_phone": "9876543218", "land_area": 5.0, "status": "active", "season": "kharif", "state": "Karnataka", "district": "Mysore", "sub_district": "Nanjangud", "village": "Chamarajanagar", "lat": 12.2958, "lng": 76.6394, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Shanti Bai", "farmer_phone": "9876543219", "land_area": 6.2, "status": "completed", "season": "rabi", "state": "Karnataka", "district": "Mysore", "sub_district": "Nanjangud", "village": "Hullahalli", "lat": 12.1206, "lng": 76.6823, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Ravi Kumar", "farmer_phone": "9876543220", "land_area": 9.0, "status": "active", "season": "both", "state": "Karnataka", "district": "Belgaum", "sub_district": "Chikodi", "village": "Nipani", "lat": 16.4003, "lng": 74.3830, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Suma Patil", "farmer_phone": "9876543221", "land_area": 4.0, "status": "pending", "season": "kharif", "state": "Karnataka", "district": "Belgaum", "sub_district": "Chikodi", "village": "Athani", "lat": 16.7260, "lng": 75.0640, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        
        # Maharashtra
        {"project_type": "biochar", "farmer_name": "Ganesh Patil", "farmer_phone": "9876543222", "land_area": 7.0, "status": "active", "season": "kharif", "state": "Maharashtra", "district": "Pune", "sub_district": "Haveli", "village": "Wagholi", "lat": 18.5867, "lng": 73.9770, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Sunita Jadhav", "farmer_phone": "9876543223", "land_area": 4.5, "status": "completed", "season": "rabi", "state": "Maharashtra", "district": "Pune", "sub_district": "Haveli", "village": "Loni Kalbhor", "lat": 18.4796, "lng": 74.0341, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Prakash Shinde", "farmer_phone": "9876543224", "land_area": 10.0, "status": "active", "season": "both", "state": "Maharashtra", "district": "Nashik", "sub_district": "Sinnar", "village": "Shirdi", "lat": 19.7668, "lng": 74.4771, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Kavita More", "farmer_phone": "9876543225", "land_area": 3.5, "status": "pending", "season": "kharif", "state": "Maharashtra", "district": "Nashik", "sub_district": "Sinnar", "village": "Niphad", "lat": 20.0791, "lng": 74.1091, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        
        # Tamil Nadu
        {"project_type": "biochar", "farmer_name": "Murugan Pillai", "farmer_phone": "9876543226", "land_area": 4.2, "status": "active", "season": "kharif", "state": "Tamil Nadu", "district": "Coimbatore", "sub_district": "Pollachi", "village": "Udumalpet", "lat": 10.5873, "lng": 77.2479, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Lakshmi Ammal", "farmer_phone": "9876543227", "land_area": 5.8, "status": "completed", "season": "rabi", "state": "Tamil Nadu", "district": "Coimbatore", "sub_district": "Pollachi", "village": "Kinathukadavu", "lat": 10.6815, "lng": 76.9900, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Selvam Rajan", "farmer_phone": "9876543228", "land_area": 6.5, "status": "active", "season": "both", "state": "Tamil Nadu", "district": "Salem", "sub_district": "Attur", "village": "Gangavalli", "lat": 11.5942, "lng": 78.5973, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Meena Kumari", "farmer_phone": "9876543229", "land_area": 2.8, "status": "pending", "season": "kharif", "state": "Tamil Nadu", "district": "Salem", "sub_district": "Attur", "village": "Thalaivasal", "lat": 11.6126, "lng": 78.5660, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        
        # Madhya Pradesh
        {"project_type": "biochar", "farmer_name": "Ram Singh", "farmer_phone": "9876543230", "land_area": 8.5, "status": "active", "season": "kharif", "state": "Madhya Pradesh", "district": "Indore", "sub_district": "Mhow", "village": "Manpur", "lat": 22.5518, "lng": 75.7580, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "agroforestry", "farmer_name": "Geeta Bai", "farmer_phone": "9876543231", "land_area": 5.0, "status": "completed", "season": "rabi", "state": "Madhya Pradesh", "district": "Indore", "sub_district": "Mhow", "village": "Betma", "lat": 22.6350, "lng": 75.6320, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
        {"project_type": "biodigester", "farmer_name": "Mohan Yadav", "farmer_phone": "9876543232", "land_area": 11.0, "status": "active", "season": "both", "state": "Madhya Pradesh", "district": "Bhopal", "sub_district": "Huzur", "village": "Kolar", "lat": 23.1860, "lng": 77.4410, "farmer_picture": "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200"},
        {"project_type": "varri", "farmer_name": "Savita Sharma", "farmer_phone": "9876543233", "land_area": 4.2, "status": "pending", "season": "kharif", "state": "Madhya Pradesh", "district": "Bhopal", "sub_district": "Huzur", "village": "Berasia", "lat": 23.6330, "lng": 77.4310, "farmer_picture": "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200"},
    ]
    
    # Add polygon coordinates for each project
    for project in sample_projects:
        lat, lng = project["lat"], project["lng"]
        delta = 0.005  # Small offset for polygon
        project["polygon_coords"] = [
            [lat - delta, lng - delta],
            [lat - delta, lng + delta],
            [lat + delta, lng + delta],
            [lat + delta, lng - delta],
            [lat - delta, lng - delta]
        ]
        project["images"] = [
            "https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400",
            "https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"
        ]
        project["metadata"] = {
            "soil_type": "Loamy",
            "water_source": "Borewell",
            "crop_grown": "Rice" if project["season"] == "kharif" else "Wheat"
        }
        project["project_id"] = f"proj_{uuid.uuid4().hex[:12]}"
        project["created_at"] = datetime.now(timezone.utc).isoformat()
        project["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.projects.insert_many(sample_projects)
    return {"message": f"Seeded {len(sample_projects)} projects successfully"}

# ============ Root Endpoint ============

@api_router.get("/")
async def root():
    return {"message": "AgriGeo Dashboard API", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
