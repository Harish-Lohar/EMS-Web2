export declare enum Role {
    ADMIN = "admin",
    HR = "hr",
    MANAGER = "manager",
    EMPLOYEE = "employee",
    TRAINEE = "trainee",
    INTERN = "intern"
}
export declare const ROLES_KEY = "roles";
export declare const Roles: (...roles: Role[]) => import("@nestjs/common").CustomDecorator<string>;
