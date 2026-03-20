import requests
import sys
import json
from datetime import datetime

class AgriGeoDashboardTester:
    def __init__(self, base_url="https://agri-geo-dashboard.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = "test_session_1774025365136"  # From test session creation
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.session_token:
            headers['Authorization'] = f'Bearer {self.session_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                
                # Print response data for successful tests (truncated)
                try:
                    resp_json = response.json()
                    if isinstance(resp_json, list):
                        print(f"   Response: List with {len(resp_json)} items")
                    elif isinstance(resp_json, dict):
                        print(f"   Response keys: {list(resp_json.keys())}")
                except:
                    print(f"   Response length: {len(response.text)} chars")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            return success, response.json() if response.headers.get('content-type', '').startswith('application/json') else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test(
            "API Root",
            "GET", 
            "",
            200,
            auth_required=False
        )

    def test_auth_me(self):
        """Test authentication endpoint"""
        return self.run_test(
            "Auth Me",
            "GET",
            "auth/me", 
            200
        )

    def test_seed_data(self):
        """Seed sample data"""
        success, response = self.run_test(
            "Seed Sample Data",
            "POST",
            "seed-data",
            200
        )
        return success, response

    def test_stats_overview(self):
        """Test stats overview endpoint"""
        return self.run_test(
            "Stats Overview",
            "GET",
            "stats/overview",
            200
        )

    def test_stats_by_state(self):
        """Test stats by state endpoint"""
        return self.run_test(
            "Stats by State",
            "GET",
            "stats/by-state",
            200
        )

    def test_projects_list(self):
        """Test projects list endpoint"""
        return self.run_test(
            "Projects List",
            "GET",
            "projects",
            200
        )

    def test_projects_with_filters(self):
        """Test projects with filters"""
        return self.run_test(
            "Projects with Filters",
            "GET",
            "projects?project_type=biochar&season=kharif",
            200
        )

    def test_search(self):
        """Test search functionality"""
        return self.run_test(
            "Search Locations",
            "GET",
            "search?q=Karnataka",
            200
        )

    def test_district_stats(self):
        """Test district stats for a specific state"""
        return self.run_test(
            "District Stats for Karnataka",
            "GET",
            "stats/by-district/Karnataka",
            200
        )

    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 60)
        print("🚀 Starting AgriGeo Dashboard Backend Tests")
        print("=" * 60)

        # Test API root
        self.test_root_endpoint()

        # Test authentication 
        auth_success, _ = self.test_auth_me()
        if not auth_success:
            print("❌ Authentication failed - stopping tests")
            return False

        # Seed data first
        print("\n📊 Seeding sample data...")
        self.test_seed_data()

        # Test core endpoints
        print("\n📈 Testing Stats Endpoints...")
        self.test_stats_overview()
        self.test_stats_by_state()

        print("\n🌾 Testing Project Endpoints...")
        self.test_projects_list() 
        self.test_projects_with_filters()

        print("\n🔍 Testing Search...")
        self.test_search()

        print("\n🗺️ Testing Drilldown...")
        self.test_district_stats()

        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 Final Results: {self.tests_passed}/{self.tests_run} tests passed")
        print("=" * 60)
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"✅ Success Rate: {success_rate:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = AgriGeoDashboardTester()
    success = tester.run_all_tests()
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())