export declare const appConfig: (() => {
    port: number;
    nodeEnv: string;
    frontendUrl: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    port: number;
    nodeEnv: string;
    frontendUrl: string;
}>;
export declare const databaseConfig: (() => {
    uri: string;
    name: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    uri: string;
    name: string;
}>;
export declare const jwtConfig: (() => {
    accessSecret: string;
    refreshSecret: string;
    accessExpiry: string;
    refreshExpiry: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    accessSecret: string;
    refreshSecret: string;
    accessExpiry: string;
    refreshExpiry: string;
}>;
export declare const redisConfig: (() => {
    host: string;
    port: number;
    password: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    host: string;
    port: number;
    password: string;
}>;
export declare const cloudinaryConfig: (() => {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    awsAccessKey: string;
    awsSecretKey: string;
    awsRegion: string;
    awsBucket: string;
    storageProvider: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    awsAccessKey: string;
    awsSecretKey: string;
    awsRegion: string;
    awsBucket: string;
    storageProvider: string;
}>;
