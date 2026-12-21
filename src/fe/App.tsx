import { Routes, Route } from "react-router";
import Home from "@/fe/pages/home";
import Login from "@/fe/pages/login";
import SignUp from "@/fe/pages/signup";

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="login" element={<Login />} />
      <Route path="signup" element={<SignUp />} />
    </Routes>
  );
}
