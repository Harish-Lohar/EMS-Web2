import { Document, Types } from 'mongoose';
import { Role } from '../../../common/decorators/roles.decorator';
export type UserDocument = User & Document;
export declare class User {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: Role;
    isActive: boolean;
    googleId: string;
    avatar: string;
    phone: string;
    refreshToken: string;
    lastLogin: Date;
    isEmailVerified: boolean;
    passwordResetToken: string;
    passwordResetExpires: Date;
    employeeId: Types.ObjectId;
}
export declare const UserSchema: import("mongoose").Schema<User, import("mongoose").Model<User, any, any, any, Document<unknown, any, User> & User & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, User, Document<unknown, {}, import("mongoose").FlatRecord<User>> & import("mongoose").FlatRecord<User> & {
    _id: Types.ObjectId;
}>;
