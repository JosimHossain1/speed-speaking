import { prisma } from "../config/prisma";
import { Errors } from "./errors";

export async function resolveTopicByIdOrSlug(idOrSlug: string) {
  const topic = await prisma.topic.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      _count: {
        select: { sentences: true },
      },
    },
  });

  if (!topic) {
    throw Errors.notFound("Topic not found");
  }

  return topic;
}

export async function resolveOptionalTopicId(
  idOrSlug?: string | null
): Promise<string | null> {
  if (!idOrSlug) return null;
  const topic = await prisma.topic.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    select: { id: true },
  });
  return topic?.id ?? null;
}
