/**
 * Layer: Application (Identity)
 */

export abstract class PasswordHasher {
  public abstract hash(plainText: string): Promise<string>;
  public abstract verify(plainText: string, passwordHash: string): Promise<boolean>;
}
