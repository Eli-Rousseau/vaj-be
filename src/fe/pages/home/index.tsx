import { Cookies } from "@/fe/utils/cookies.mjs";
import { TokenManager } from "@/core/tokens";

export default function Home() {
    const tokens = Cookies.get("tokens") as any;    
    const payload = TokenManager.decodeJWTPayload(tokens?.accessToken);
    const email = payload?.email as any;
    return (
        <>
            {
                email ?
                <p>Welcome {email}!</p> :
                <p>Welcome to the home page!</p>
            }    
        </>
    );
}