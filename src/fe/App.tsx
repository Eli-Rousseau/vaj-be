import { Routes, Route } from "react-router";
import Home from "@/fe/pages/home";
import Login from "@/fe/pages/login";

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="login" element={<Login />} />
    </Routes>
  );
}
