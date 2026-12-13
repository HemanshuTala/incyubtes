import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { SafeUser, toSafeUser, userRepository } from '../repositories/user.repository';
import { signAuthToken } from '../utils/jwt';
import { RegisterInput } from '../validators/auth.validator';

export interface AuthResult {
  user: SafeUser;
  token: string;
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await userRepository.findByEmail(normalizedEmail);

    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const createdUser = await userRepository.createUser({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: Role.USER,
    });

    const token = signAuthToken({
      sub: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
    });

    return {
      user: toSafeUser(createdUser),
      token,
    };
  },
};
