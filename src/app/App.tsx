import { RouterProvider } from "react-router";
import { router } from "./routes";
import { usePushNotifications } from "./lib/usePushNotifications";

function AppWithPush() {
  // Register service worker for push notifications on mount
  usePushNotifications();
  return <RouterProvider router={router} />;
}

export default function App() {
  return <AppWithPush />;
}
