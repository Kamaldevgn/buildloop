import { Block } from '../db/models/Block.js';

export async function getHiddenUserIds(userId) {
  const blocks = await Block.find({
    $or: [{ blocker: userId }, { blocked: userId }],
  })
    .select('blocker blocked')
    .lean();

  return blocks.map((block) =>
    String(block.blocker) === String(userId) ? block.blocked : block.blocker,
  );
}
