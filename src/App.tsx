import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig } from "./services/wallet";
import Shell from "./components/Shell";
import Dashboard from "./pages/Dashboard";
import WhaleScout from "./pages/WhaleScout";
import WhaleProfile from "./pages/WhaleProfile";
import Opportunities from "./pages/Opportunities";
import Agent from "./pages/Agent";
import Portfolio from "./pages/Portfolio";
import Strategy from "./pages/Strategy";
import Activity from "./pages/Activity";
import Connections from "./pages/Connections";
import Accounts from "./pages/Accounts";

const queryClient = new QueryClient();

export default function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Shell>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/whales" element={<WhaleScout />} />
              <Route path="/whales/:address" element={<WhaleProfile />} />
              <Route path="/opportunities" element={<Opportunities />} />
              <Route path="/agent" element={<Agent />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/activity" element={<Activity />} />
              <Route path="/connections" element={<Connections />} />
            </Routes>
          </Shell>
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
