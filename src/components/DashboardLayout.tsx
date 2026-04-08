import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from '@/assets/logo.png';
import { getCurrentSession } from "@/lib/auth";

import { 
  SidebarProvider, 
  Sidebar, 
  SidebarHeader, 
  SidebarContent, 
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  LayoutDashboard, 
  Sprout, 
  Bell, 
  CloudSun, 
  BarChart3, 
  Settings,
  LogOut,
  User,
  HelpCircle
} from "lucide-react";

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [userInitial, setUserInitial] = useState("U");
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const session = getCurrentSession();
    if (session && session.email) {
      // Get first letter of email (before @) as initial
      const initial = session.email.charAt(0).toUpperCase();
      setUserInitial(initial);
      setUserEmail(session.email);
    }
  }, []);

  const handleLogout = () => {
    // Clear authentication from localStorage
    localStorage.removeItem("auth");
    // Redirect to login
    navigate("/login");
  };

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Live Alerts", path: "/live-alerts", icon: Bell },
    { name: "Weather", path: "/weather", icon: CloudSun },
    { name: "Environmental Conditions", path: "/environmental-conditions", icon: BarChart3 }
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-background flex mt-[8vh]">
      <div className="border-r">
        <SidebarProvider>
          <Sidebar>
          <SidebarHeader className="p-2 border-b flex items-center justify-between mt-[1vh]">
  <Link to="/" className="flex items-center gap-2 px-3 py-2 ">
    <div className="p-2 rounded-lg  group-hover:opacity-90 transition-smooth">
    <img src={logo} alt="FarmFIT Logo" className="h-[8.5vh] w-auto object-contain bg-transparent rounded-lg" />
   </div>
  </Link>
</SidebarHeader> 
    
          <SidebarContent className="p-2">
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.path)}
                    className="hover:bg-accent/50"
                  >
                   <Link 
  to={item.path} 
  className={`flex items-center p-2 rounded-lg transition 
              ${isActive(item.path) ? "bg-blue-500 text-white" : "text-gray-700 hover:bg-gray-100"}`}
>
  {/* Render the icon if it exists */}
  {item.icon && <item.icon className="w-5 h-5 mr-2" />}
  
  {/* Render the item name */}
  <span>{item.name}</span>
</Link>
                    
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
    
          <SidebarFooter className="p-4 border-t">
          </SidebarFooter>
        </Sidebar>
        </SidebarProvider>
      </div>

      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">
                {navItems.find(item => item.path === location.pathname)?.name}
              </h1>
              <p className="text-muted-foreground">
                Agricultural monitoring and analytics
              </p>
            </div>
            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Avatar className="h-8 w-8 hover:ring-2 hover:ring-primary transition-smooth cursor-pointer">
                    <AvatarFallback>{userInitial}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium text-foreground">{userEmail}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="w-4 h-4 mr-2" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          {children}
            
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;