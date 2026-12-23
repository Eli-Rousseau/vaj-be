import { useState } from "react";
import { Button } from "@/fe/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/fe/components/shadcn/card";
import { Input } from "@/fe/components/shadcn/input";
import { Label } from "@/fe/components/shadcn/label";
import "@/fe/pages/signup/style.scss";
import { useNavigate } from "react-router";
import { Field } from "@base-ui/react/field";
import { isValidEmail, isValidPassword } from "@/core/validate";
import { VAJAuth } from "@/fe/sdks/vaj";
import { Cookies } from "@/fe/utils/cookies.mjs";

const SignUp = () => {
    const [email, setEmail] = useState<string>("");
    const validEmail = isValidEmail(email) || email === "";

    const [password1, setPassword1] = useState<string>("");
    const validPassword1 = isValidPassword(password1) || password1 === "";

    const [password2, setPassword2] = useState<string>("");
    const validPassword2 = password2 === password1 || password2 === "";

    const validSignUpForm = email !== "" && validEmail 
        && password1 !== "" && validPassword1
        && password2 !== "" && validPassword2;

    const handleClickSignUp = async () => {    
      const data = new TextEncoder().encode(password1);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hash = Array.from(new Uint8Array(hashBuffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      const vajAuth = new VAJAuth({ email, password: hash });
      try {
        const tokens = await vajAuth.register();
        console.log(tokens);
        Cookies.set("tokens", tokens, { expires: 30 });
      } catch (error) {
        // 1. Email already exists
        // 2. Input not valid
        // 3. Server error
      }
    };

    return (
    <div className="login__container">
      <div className="login__container-child">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Create your account</CardTitle>
            <CardDescription>
              Fill in the form to create your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label htmlFor="email">Email</Label>
            <Field.Root
              name="email"
              validationMode="onChange"
              validate={() => validEmail === true ? null : "NOT VALID"}
            >
              <Input
                id="email"
                type="email"
                placeholder="my@example.com"
                onChange={(e) => setEmail(e.target.value)}
              />
                { 
                  !validEmail ? 
                    <p className="signup__warning">
                        Please enter a valid email address
                    </p> 
                    : null 
                }
            </Field.Root>
            <Label htmlFor="password">Password</Label>
            <Field.Root
              name="password1"
              validationMode="onChange"
              validate={() => validPassword1 === true ? null : "NOT VALID"}
            >
              <Input
                id="password1"
                value={password1}
                type="password"
                showPasswordToggle
                onChange={(e) => setPassword1(e.target.value)}
              />
                { 
                  !validPassword1 ? 
                    <ul className="signup__warning">
                        <li>Longer than 8 characters.</li>
                        <li>Includes lower and uppercase alphabethical characters.</li>
                        <li>Includes numerical characters.</li>
                        <li>Includes punctuation marks.</li>
                    </ul> 
                    : null 
                }
            </Field.Root>
            <Label htmlFor="password">Repeat password</Label>
            <Field.Root
              name="password2"
              validationMode="onChange"
              validate={() => validPassword2 === true ? null : "NOT VALID"}
            >
              <Input
                id="password2"
                value={password2}
                type="password"
                showPasswordToggle
                onChange={(e) => setPassword2(e.target.value)}
              />
                { 
                  !validPassword2 ? 
                    <p className="signup__warning">
                        Passwords are not matching.
                    </p> 
                    : null 
                }
            </Field.Root>
            <Button 
                className="w-full"
                disabled={!validSignUpForm}
                onClick={handleClickSignUp}
            >
                Sign up
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignUp;