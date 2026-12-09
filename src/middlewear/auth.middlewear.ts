import { Context, Next } from "hono";
import { Bindings } from "../index";
import { getSignedCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import { HTTPException } from "hono/http-exception";
import { roleCodes } from "../constants/app.constants";
import { createPrisma } from "../lib/prisma";

export type User = {
    id: string
    fullname: string
    role: {
        id: number
        name: string
        slug: string
    }
    verified: boolean
    exp: number
}

export type Variables = {
    user: User
}

const isAdminRole = (slug: unknown) => typeof slug === "string" && slug.toLowerCase() === roleCodes.ADMIN;

export const jwtMiddleware = async (c: Context<{ Bindings: Bindings, Variables: Variables }>, next: Next) => {
    const cookieSecret = (c.env?.COOKIE_SECRET || process.env.COOKIE_SECRET) as string;
    const token = await getSignedCookie(c, cookieSecret, "auth_token");
    const jwtSecrete = (c.env?.JWT_SECRET || process.env.JWT_SECRET) as string

    if (!token) {
        throw new HTTPException(401, { message: "Unauthorized." });
    }

    try {
        const decodedPayload = await verify(
            token as string,
            jwtSecrete,
            'HS256',
        );

        c.set("user", decodedPayload as unknown as User);

    } catch (error) {
        const message = error instanceof Error ? error.message : "Unauthorized";
        throw new HTTPException(401, { message });
    }
    await next();
}

export const checkAdminMiddleWear = async (c: Context<{ Bindings: Bindings, Variables: Variables }>, next: Next) => {

    const cookieSecrete = (c.env?.COOKIE_SECRET || process.env.COOKIE_SECRET) as string;
    const token = await getSignedCookie(c, cookieSecrete, "auth_token");
    const jwtSecrete = (c.env?.JWT_SECRET || process.env.JWT_SECRET) as string
    const prisma = await createPrisma(c.env.DB);

    if (!token) throw new HTTPException(401, { message: "Unauthorized" });

    try {
        const decodecPayload = await verify(
            token as string,
            jwtSecrete,
            "HS256"
        )

        if (!isAdminRole((decodecPayload.role as User["role"] | undefined)?.slug)) {
            throw new HTTPException(401, { message: "Unauthorized." })
        }

        if (!decodecPayload) {
            throw new HTTPException(401, { message: "Unauthorized." })
        }

        const adminCheck = await prisma.users.findUnique({
            where: {
                id: decodecPayload.id as unknown as string
            },
            select: {
                role: {
                    select: {
                        slug: true
                    }
                }
            }
        })

        if (!isAdminRole(adminCheck?.role.slug)) {
            throw new HTTPException(401, { message: "Unauthorized." })
        }

    } catch (error) {
        const message = error instanceof Error ? error.message : "Unauthorized";
        throw new HTTPException(401, { message });
    }

    await next();
}
