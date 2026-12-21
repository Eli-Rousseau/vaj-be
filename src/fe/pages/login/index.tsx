import { useState } from "react";
import { Button } from "@/fe/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/fe/components/shadcn/card";
import { Input } from "@/fe/components/shadcn/input";
import { Label } from "@/fe/components/shadcn/label";
import "@/fe/pages/login/style.scss";
import { useNavigate } from "react-router";

export const title = "Login Card";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  
  const handleClickSignUp = () => {
    navigate("/signup");
  };

  return (
    <div className="login__container">
      <div className="login__container-child">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Login to your account</CardTitle>
            <CardDescription>
              Enter your email below to login to your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="my@example.com"
                type="email"
                value={email}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <a className="text-sm hover:underline" href="#">
                  Forgot your password?
                </a>
              </div>
              <Input
                id="password"
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                value={password}
              />
            </div>
            <Button className="w-full">Login</Button>
            <div className="login__providers">
              <Button className="w-full h-full" variant="outline">
                <img src="src/fe/assets/logo-google.svg" alt="Logo Google" className="login__logo"></img>
              </Button>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center">
            <p className="text-muted-foreground text-sm">
              Don't have an account?{" "}
              <a className="underline login__signup-link" onClick={handleClickSignUp}>
                Sign up
              </a>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Login;
