import { createBrowserRouter, redirect } from "react-router";
import { Root } from "./Root";
import { SplashScreen } from "./screens/SplashScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { FeedScreen } from "./screens/FeedScreen";
import { ExploreScreen } from "./screens/ExploreScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { EditProfileScreen } from "./screens/EditProfileScreen";
import { ChatListScreen } from "./screens/ChatListScreen";
import { ChatDetailScreen } from "./screens/ChatDetailScreen";
import { NotificationsScreen } from "./screens/NotificationsScreen";
import { PremiumScreen } from "./screens/PremiumScreen";
import { UploadScreen } from "./screens/UploadScreen";
import { AdminScreen } from "./screens/AdminScreen";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, loader: () => redirect("/splash") },
      { path: "splash", Component: SplashScreen },
      { path: "login", Component: LoginScreen },
      { path: "feed", Component: FeedScreen },
      { path: "explore", Component: ExploreScreen },
      { path: "upload", Component: UploadScreen },
      { path: "create", Component: UploadScreen },
      { path: "chat", Component: ChatListScreen },
      { path: "chat/:id", Component: ChatDetailScreen },
      { path: "notifications", Component: NotificationsScreen },
      { path: "profile", Component: ProfileScreen },
      { path: "profile/:id", Component: ProfileScreen },
      { path: "edit-profile", Component: EditProfileScreen },
      { path: "premium", Component: PremiumScreen },
      { path: "admin", Component: AdminScreen },
      { path: "*", loader: () => redirect("/feed") },
    ],
  },
]);