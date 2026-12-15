//占位实现：先固定返回一个测试用户，等真正的登录接口到位后替换

import { createContext,useContext } from "react";
import type { ReactNode } from "react";
import type { User } from "../api/client";

interface AuthValue
{
    user:User | null;
    initializing:boolean;
    logout:() => void;
}

const TEST_USER:User = { id:'test', username:'测试玩家' };

const AuthContext = createContext<AuthValue>({
    user:null,
    initializing:false,
    logout:() => {},
});

export function AuthProvider({children}:{children:ReactNode})
{
    return(
        <AuthContext.Provider value={{user:TEST_USER, initializing:false, logout:() => {}}}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth()
{
    return useContext(AuthContext);
}
