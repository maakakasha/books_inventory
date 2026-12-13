/**
 * Layer: Infrastructure (Services)
 */

import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { PasswordHasher } from '../../application/identity/abstractions/password-hasher';

const scryptAsync = promisify(scrypt);

@Injectable()
export class ScryptPasswordHasher extends PasswordHasher {
  public async hash(plainText: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(plainText, salt, 64)) as Buffer;
    return `${salt}:${derivedKey.toString('hex')}`;
  }

  public async verify(plainText: string, passwordHash: string): Promise<boolean> {
    const [salt, storedHex] = passwordHash.split(':');
    if (!salt || !storedHex) {
      return false;
    }
    const derivedKey = (await scryptAsync(plainText, salt, 64)) as Buffer;
    const storedKey = Buffer.from(storedHex, 'hex');
    if (derivedKey.length !== storedKey.length) {
      return false;
    }
    return timingSafeEqual(derivedKey, storedKey);
  }
}
