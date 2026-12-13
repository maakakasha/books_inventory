/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import { Email, FullName, User, UserRepository, UserRole } from '../../../../domain/identity';
import { UserId } from '../../../../shared/kernel';
import { SqliteDatabaseService } from '../sqlite-database.service';
import { SqliteUnitOfWork } from '../sqlite-unit-of-work';

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  role: string;
  created_at_utc: string;
}

@Injectable()
export class SqliteUserRepository extends UserRepository {
  public constructor(
    private readonly database: SqliteDatabaseService,
    private readonly unitOfWork: SqliteUnitOfWork,
  ) {
    super();
  }

  public async findById(id: UserId): Promise<User | null> {
    const stmt = this.database.connection.prepare(
      'SELECT id, email, full_name, password_hash, role, created_at_utc FROM users WHERE id = ?',
    );
    const row = stmt.get(id.value) as UserRow | undefined;
    return row ? this.toDomain(row) : null;
  }

  public async findByEmail(email: Email): Promise<User | null> {
    const stmt = this.database.connection.prepare(
      'SELECT id, email, full_name, password_hash, role, created_at_utc FROM users WHERE email = ? COLLATE NOCASE',
    );
    const row = stmt.get(email.value) as UserRow | undefined;
    return row ? this.toDomain(row) : null;
  }

  public async save(user: User): Promise<void> {
    this.unitOfWork.enqueue((db) => {
      db.prepare(
        `INSERT INTO users (id, email, full_name, password_hash, role, created_at_utc)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           email = excluded.email,
           full_name = excluded.full_name,
           password_hash = excluded.password_hash,
           role = excluded.role`,
      ).run(
        user.id.value,
        user.email.value,
        user.fullName.value,
        user.passwordHash,
        user.role.value,
        user.createdAtUtc.toISOString(),
      );
    });
  }

  private toDomain(row: UserRow): User {
    const roleResult = UserRole.create(row.role);
    return User.reconstitute({
      id: UserId.fromTrusted(row.id),
      email: Email.fromTrusted(row.email),
      fullName: FullName.fromTrusted(row.full_name),
      passwordHash: row.password_hash,
      role: roleResult.isSuccess ? roleResult.value : UserRole.CUSTOMER,
      createdAtUtc: new Date(row.created_at_utc),
    });
  }
}
