import React from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { MapPin, Sprout, Trees, Droplets, ArrowRight } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const { isLoggedIn, login } = React.useContext(AuthContext);

  React.useEffect(() => {
    if (isLoggedIn) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const handleLogin = () => {
    login();
    navigate("/dashboard");
  };

  const features = [
    {
      icon: <Sprout className="w-6 h-6" />,
      title: "Varri (Rice)",
      description: "62K+ records from Telangana - Track rice cultivation across 6 districts"
    },
    {
      icon: <Trees className="w-6 h-6" />,
      title: "Agroforestry",
      description: "15K+ records from Karnataka - Coconut plantation with GeoJSON boundaries"
    },
    {
      icon: <MapPin className="w-6 h-6" />,
      title: "Geo Drilldown",
      description: "Navigate from state to district to block to village level with ease"
    },
    {
      icon: <Droplets className="w-6 h-6" />,
      title: "Farmer Details",
      description: "Access detailed farmer info, yields, crop details and agent data"
    }
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F2] relative overflow-hidden" data-testid="landing-page">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-[#E1F2E6] via-transparent to-[#C2E3CD]"></div>
      </div>

      {/* Hero Section */}
      <div className="relative z-10">
        {/* Navigation */}
        <nav className="px-6 py-4 lg:px-12">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#1A4D2E] rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                AgriGeo
              </span>
            </div>
            <Button
              onClick={handleLogin}
              data-testid="login-btn-nav"
              className="bg-[#1A4D2E] hover:bg-[#163D26] text-white rounded-xl px-6"
            >
              Sign In
            </Button>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-16 pb-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="space-y-4">
                <span className="inline-block px-4 py-2 bg-[#E1F2E6] text-[#1A4D2E] rounded-full text-sm font-medium">
                  Sustainability Dashboard
                </span>
                <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-[#123220] leading-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Track Agricultural Projects at
                  <span className="text-[#3F8F5E]"> Every Level</span>
                </h1>
                <p className="text-lg text-slate-600 max-w-xl leading-relaxed">
                  Navigate from national overview to village-level details. Monitor biochar, agroforestry, and sustainability initiatives with precision geo-drilldown.
                </p>
              </div>

              <div className="flex flex-wrap gap-4">
                <Button
                  onClick={handleLogin}
                  data-testid="get-started-btn"
                  className="bg-[#1A4D2E] hover:bg-[#163D26] text-white rounded-xl px-8 py-6 text-lg flex items-center gap-2"
                >
                  Get Started
                  <ArrowRight className="w-5 h-5" />
                </Button>
                <Button
                  variant="outline"
                  data-testid="learn-more-btn"
                  className="border-[#1A4D2E] text-[#1A4D2E] hover:bg-[#E1F2E6] rounded-xl px-8 py-6 text-lg"
                >
                  Learn More
                </Button>
              </div>

              {/* Stats */}
              <div className="flex gap-8 pt-4">
                <div>
                  <div className="text-3xl font-bold text-[#1A4D2E]" style={{ fontFamily: 'Manrope, sans-serif' }}>77K+</div>
                  <div className="text-sm text-slate-500">Total Records</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-[#1A4D2E]" style={{ fontFamily: 'Manrope, sans-serif' }}>2</div>
                  <div className="text-sm text-slate-500">States</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-[#1A4D2E]" style={{ fontFamily: 'Manrope, sans-serif' }}>9+</div>
                  <div className="text-sm text-slate-500">Districts</div>
                </div>
              </div>
            </div>

            {/* Right Content - Hero Image */}
            <div className="relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-[#1A4D2E]/10">
                <img
                  src="https://images.unsplash.com/photo-1695129761854-989e227b0684?w=800"
                  alt="Agricultural landscape"
                  className="w-full h-[500px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A4D2E]/60 to-transparent"></div>
                
                {/* Floating Stats Card */}
                <div className="absolute bottom-6 left-6 right-6 glass-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#10B981] rounded-full flex items-center justify-center">
                        <Sprout className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-[#123220]">Total Records</div>
                        <div className="text-2xl font-bold text-[#1A4D2E]">77,572</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-slate-500">Projects</div>
                      <div className="text-lg font-semibold text-[#3F8F5E]">Varri + Agroforestry</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Map Pin */}
              <div className="absolute -top-4 -right-4 w-16 h-16 bg-[#D97706] rounded-2xl flex items-center justify-center shadow-lg animate-bounce">
                <MapPin className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-[#123220] mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Multi-Project Dashboard Features
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Comprehensive tracking of agricultural projects across Telangana and Karnataka
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white border border-[#E1F2E6] rounded-2xl p-6 lift-hover cursor-pointer group"
              >
                <div className="w-12 h-12 bg-[#E1F2E6] rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#1A4D2E] transition-colors">
                  <span className="text-[#1A4D2E] group-hover:text-white transition-colors">
                    {feature.icon}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#123220] mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
          <div className="bg-[#1A4D2E] rounded-3xl p-8 lg:p-12 text-center">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Ready to Explore Your Projects?
            </h2>
            <p className="text-[#96CCAA] mb-8 max-w-xl mx-auto">
              Sign in to access the interactive map dashboard and drill down from India to village level
            </p>
            <Button
              onClick={handleLogin}
              data-testid="cta-signin-btn"
              className="bg-white text-[#1A4D2E] hover:bg-[#E1F2E6] rounded-xl px-8 py-6 text-lg font-semibold"
            >
              Enter Dashboard
            </Button>
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-[#E1F2E6] py-8 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#1A4D2E] rounded-lg flex items-center justify-center">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-[#123220]">AgriGeo Dashboard</span>
            </div>
            <p className="text-sm text-slate-500">
              © 2024 AgriGeo. Empowering sustainable agriculture through data.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;
