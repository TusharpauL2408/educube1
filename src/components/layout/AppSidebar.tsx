"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  BookOpen,
  LayoutDashboard,
  FileText,
  PlusCircle,
  LogOut,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/AuthContext";

const logo = "/OIP-removebg-preview.png";
const instructorAvatar = "/instruct.png";
const learnerAvatar = "/learner.png";

export function AppSidebar() {
  const isMobile = useIsMobile();
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/signin");
  };

  // Dashboard item with url based on role
  const dashboardItem = {
    title: "Dashboard",
    url: user?.role === "instructor" ? "/instructor/dashboard" : "/",
    icon: LayoutDashboard,
  };

  // Common navigation items (available to both learners and instructors)
  const commonItems = [
    dashboardItem,
    {
      title: "My Courses",
      url: "/courses",
      icon: BookOpen,
    },
    {
      title: "Resources",
      url: "/resources",
      icon: FileText,
    },
  ];

  // Instructor-specific items
  const instructorItems = [
    {
      title: "Create Course",
      url: "/create-course",
      icon: PlusCircle,
    },
  ];

  // Determine which menu items to show based on user role
  const menuItems = [
    ...commonItems,
    ...(user?.role === "instructor" ? instructorItems : []),
  ];

  return (
    <Sidebar className="border-r border-border">
      <SidebarHeader className="py-4 px-6 flex flex-col items-center gap-4">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={32} height={32} alt="EduCube logo" />
            <span className="font-semibold text-lg">EduCube</span>
          </div>
          {isMobile && <SidebarTrigger />}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link href={item.url} className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-4">
        <div className="flex items-center gap-3 rounded-md p-2">
          <Avatar>
            <AvatarImage
              src={
                user?.role === "instructor" ? instructorAvatar : learnerAvatar
              }
            />
            <AvatarFallback>
              {user?.username?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-lg font-medium">
              {user?.username || "User"}
            </span>
            <span className="text-sm text-muted-foreground capitalize">
              {user?.role || "Guest"}
            </span>
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full flex items-center gap-2"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
