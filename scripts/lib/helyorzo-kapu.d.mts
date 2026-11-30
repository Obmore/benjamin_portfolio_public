export declare const JEL: string
export declare function helyorzok(fajlok: { utvonal: string; szoveg: string }[]): { utvonal: string; talalatok: string[] }[]
export declare function kapuUzenet(lista: { utvonal: string; talalatok: string[] }[]): string
export declare function elesBuild(env?: Record<string, string | undefined>): boolean
export declare function palyazatBuild(env?: Record<string, string | undefined>): boolean
