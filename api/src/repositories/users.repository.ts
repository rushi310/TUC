import { ObjectId } from 'mongodb';
import type { Collections, UserDoc } from '../db.ts';

export interface NewUser {
  email: string;
  name: string;
  passwordHash: string;
}

export function usersRepository(c: Collections) {
  return {
    findByEmail: (email: string) => c.users.findOne({ email }),

    findById: (id: string) => (ObjectId.isValid(id) ? c.users.findOne({ _id: new ObjectId(id) }) : Promise.resolve(null)),

    async create(input: NewUser): Promise<UserDoc> {
      const now = new Date();
      const doc: UserDoc = {
        _id: new ObjectId(),
        ...input,
        role: 'learner',
        status: 'active',
        failedLogins: 0,
        lockedUntil: null,
        lastLoginAt: null,
        passwordChangedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await c.users.insertOne(doc);
      return doc;
    },

    /** Counts a failed password atomically; locks the account once the limit is reached. */
    async recordFailedLogin(id: ObjectId, maxFailures: number, lockMinutes: number): Promise<void> {
      const user = await c.users.findOneAndUpdate(
        { _id: id },
        { $inc: { failedLogins: 1 }, $set: { updatedAt: new Date() } },
        { returnDocument: 'after', projection: { failedLogins: 1 } },
      );
      if (user && user.failedLogins >= maxFailures) {
        await c.users.updateOne(
          { _id: id },
          { $set: { failedLogins: 0, lockedUntil: new Date(Date.now() + lockMinutes * 60_000) } },
        );
      }
    },

    recordSuccessfulLogin: (id: ObjectId, newHash?: string) =>
      c.users.updateOne(
        { _id: id },
        {
          $set: {
            failedLogins: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
            ...(newHash ? { passwordHash: newHash } : {}),
          },
        },
      ),
  };
}

export type UsersRepository = ReturnType<typeof usersRepository>;
