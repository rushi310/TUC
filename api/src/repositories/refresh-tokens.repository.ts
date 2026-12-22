import { ObjectId } from 'mongodb';
import type { Collections, RefreshTokenDoc } from '../db.ts';

export function refreshTokensRepository(c: Collections) {
  return {
    async create(input: { userId: ObjectId; tokenHash: string; family: string; expiresAt: Date; familyExpiresAt: Date }) {
      const doc: RefreshTokenDoc = { _id: new ObjectId(), ...input, createdAt: new Date(), rotatedAt: null, replacedBy: null, revokedAt: null };
      await c.refreshTokens.insertOne(doc);
      return doc;
    },

    findByHash: (tokenHash: string) => c.refreshTokens.findOne({ tokenHash }),

    /**
     * Marks a token as used, only if nobody else used it first. Returns false when another request
     * already rotated it, so two concurrent refreshes can never both succeed with the same token.
     */
    async claim(id: ObjectId, successorHash: string): Promise<boolean> {
      const result = await c.refreshTokens.updateOne(
        { _id: id, replacedBy: null, revokedAt: null },
        { $set: { replacedBy: successorHash, rotatedAt: new Date() } },
      );
      return result.modifiedCount === 1;
    },

    revokeFamily: (family: string) =>
      c.refreshTokens.updateMany({ family, revokedAt: null }, { $set: { revokedAt: new Date() } }),

    revokeAllForUser: (userId: ObjectId) =>
      c.refreshTokens.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } }),
  };
}

export type RefreshTokensRepository = ReturnType<typeof refreshTokensRepository>;
