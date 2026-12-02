import { Routes, Route } from "react-router";
import Home from "@/fe/pages/Home";
import Login from "@/fe/pages/Login";

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="login" element={<Login />} />
    </Routes>
  );
}
