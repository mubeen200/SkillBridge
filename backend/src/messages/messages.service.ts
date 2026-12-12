import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { serializeMessage, serializeSession } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import { SendMessageDto, SetThreadReadDto } from './dto/messages.dto';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  private async getBlockedIds(userId: string): Promise<Set<string>> {
    const blocks = await this.prisma.block.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      select: { blockerId: true, blockedId: true },
    });
    return new Set(blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId)));
  }

  async getInbox(userId: string) {
    const blockedIds = await this.getBlockedIds(userId);
    const messages = await this.prisma.message.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true } },
        receiver: { select: { id: true, fullName: true, avatarUrl: true } },
        session: {
          select: {
            id: true,
            scheduledAt: true,
            isSwap: true,
            status: true,
            skillListing: { select: { title: true } },
          },
        },
      },
    });

    const threadsMap = new Map<string, any>();
    for (const msg of messages) {
      const other = msg.senderId === userId ? msg.receiver : msg.sender;
      if (blockedIds.has(other.id)) continue;

      if (!threadsMap.has(other.id)) {
        threadsMap.set(other.id, {
          otherUser: {
            id: other.id,
            fullName: other.fullName,
            avatarUrl: other.avatarUrl ?? '',
          },
          lastMessage: serializeMessage(msg),
          session: msg.session
            ? {
                id: msg.session.id,
                skillTitle: msg.session.skillListing?.title ?? 'Skill Session',
                scheduledAt: msg.session.scheduledAt,
                isSwap: Boolean(msg.session.isSwap),
                status: msg.session.status,
              }
            : undefined,
          unreadCount: 0,
        });
      } else if (!threadsMap.get(other.id).session && msg.session) {
        threadsMap.get(other.id).session = {
          id: msg.session.id,
          skillTitle: msg.session.skillListing?.title ?? 'Skill Session',
          scheduledAt: msg.session.scheduledAt,
          isSwap: Boolean(msg.session.isSwap),
          status: msg.session.status,
        };
      }

      if (msg.receiverId === userId && msg.senderId !== userId && !msg.isRead) {
        threadsMap.get(other.id).unreadCount += 1;
      }
    }

    return Array.from(threadsMap.values());
  }

  /**
   * Swipe action on the inbox. Reading clears every message the other person sent you;
   * "unread" flags only their latest message, like iOS Messages. Your own Notes are always read.
   */
  async setThreadRead(userId: string, otherUserId: string, read: boolean) {
    if (userId !== otherUserId) {
      if (read) {
        await this.prisma.message.updateMany({
          where: { senderId: otherUserId, receiverId: userId, isRead: false },
          data: { isRead: true },
        });
      } else {
        const latest = await this.prisma.message.findFirst({
          where: { senderId: otherUserId, receiverId: userId },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
        });
        if (!latest) throw new BadRequestException('There is no message from this person to mark unread');
        await this.prisma.message.update({ where: { id: latest.id }, data: { isRead: false } });
      }
    }
    const unreadCount = await this.prisma.message.count({
      where: { senderId: otherUserId, receiverId: userId, isRead: false, NOT: { senderId: userId } },
    });
    return { unreadCount };
  }

  async getThread(userId: string, otherUserId: string) {
    const isSelf = userId === otherUserId;

    const [otherUser, blocked] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: otherUserId },
        select: { id: true, fullName: true, avatarUrl: true },
      }),
      isSelf
        ? Promise.resolve(null)
        : this.prisma.block.findFirst({
            where: {
              OR: [
                { blockerId: userId, blockedId: otherUserId },
                { blockerId: otherUserId, blockedId: userId },
              ],
            },
            select: { id: true },
          }),
    ]);

    if (!otherUser) throw new NotFoundException('User not found');
    if (blocked) throw new ForbiddenException('You cannot view messages with this user');

    await this.prisma.message.updateMany({
      where: { senderId: otherUserId, receiverId: userId, isRead: false },
      data: { isRead: true },
    });

    const [messages, latestSession] = await Promise.all([
      this.prisma.message.findMany({
        where: isSelf
          ? { senderId: userId, receiverId: userId }
          : {
              OR: [
                { senderId: userId, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: userId },
              ],
            },
        orderBy: { createdAt: 'asc' },
      }),
      isSelf
        ? Promise.resolve(null)
        : this.prisma.session.findFirst({
            where: {
              OR: [
                { mentorId: userId, learnerId: otherUserId },
                { mentorId: otherUserId, learnerId: userId },
              ],
            },
            orderBy: { scheduledAt: 'desc' },
            include: {
              skillListing: {
                select: { id: true, title: true, durationMins: true, accessibilityTags: true },
              },
              mentor: { select: { id: true, fullName: true, avatarUrl: true } },
              learner: { select: { id: true, fullName: true, avatarUrl: true } },
              review: { select: { id: true } },
            },
          }),
    ]);

    return {
      otherUser: {
        id: otherUser.id,
        fullName: otherUser.fullName,
        avatarUrl: otherUser.avatarUrl ?? '',
      },
      session: latestSession ? serializeSession(latestSession) : undefined,
      messages: messages.map(serializeMessage),
    };
  }

  async sendMessage(senderId: string, dto: SendMessageDto) {
    const isSelf = senderId === dto.receiverId;

    const trimmedBody = dto.body.trim();
    if (!trimmedBody) {
      throw new BadRequestException('Message body cannot be empty');
    }

    const [receiver, blocked] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: dto.receiverId },
        select: { id: true },
      }),
      isSelf
        ? Promise.resolve(null)
        : this.prisma.block.findFirst({
            where: {
              OR: [
                { blockerId: senderId, blockedId: dto.receiverId },
                { blockerId: dto.receiverId, blockedId: senderId },
              ],
            },
            select: { id: true },
          }),
    ]);

    if (!receiver) {
      throw new NotFoundException('Recipient not found');
    }
    if (blocked) {
      throw new ForbiddenException('You cannot message this user');
    }

    if (dto.sessionId && !isSelf) {
      const session = await this.prisma.session.findUnique({
        where: { id: dto.sessionId },
        select: { id: true, mentorId: true, learnerId: true },
      });
      if (!session) {
        throw new NotFoundException('Linked session not found');
      }
      const isParticipantPair =
        (session.mentorId === senderId && session.learnerId === dto.receiverId) ||
        (session.mentorId === dto.receiverId && session.learnerId === senderId);
      if (!isParticipantPair) {
        throw new ForbiddenException('You cannot attach a session you are not part of');
      }
    }

    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      select: { fullName: true },
    });

    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          senderId,
          receiverId: dto.receiverId,
          sessionId: isSelf ? undefined : dto.sessionId,
          body: trimmedBody,
          isRead: isSelf,
        },
      });

      if (!isSelf) {
        await tx.notification.create({
          data: {
            userId: dto.receiverId,
            type: NotificationType.NEW_MESSAGE,
            title: `New message from ${sender?.fullName ?? 'a community member'}`,
            body: trimmedBody.slice(0, 80),
            referenceId: senderId,
          },
        });
      }

      return created;
    });

    return serializeMessage(message);
  }
}
