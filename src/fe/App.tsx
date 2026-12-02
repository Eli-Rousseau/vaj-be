import { Routes, Route } from "react-router";
import Home from "@/fe/Pages/Home";
import Login from "@/fe/Pages/Login";

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="login" element={<Login />} />
    </Routes>
  );
}
