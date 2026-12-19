import { AppRoutes } from "./routes/app-routes";

import { AuthProvider } from "./auth/auth-provider";

function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}

export default App;
