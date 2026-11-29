import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { serializeMessage, serializeSession } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import { SendMessageDto } from './dto/messages.dto';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  async getInbox(userId: string) {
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
      }
      if (msg.receiverId === userId && !msg.isRead) {
        threadsMap.get(other.id).unreadCount += 1;
      }
    }

    return Array.from(threadsMap.values());
  }

  async getThread(userId: string, otherUserId: string) {
    const otherUser = await this.prisma.user.findUnique({
      where: { id: otherUserId },
      select: { id: true, fullName: true, avatarUrl: true },
    });
    if (!otherUser) throw new NotFoundException('User not found');

    await this.prisma.message.updateMany({
      where: { senderId: otherUserId, receiverId: userId, isRead: false },
      data: { isRead: true },
    });

    const [messages, latestSession] = await Promise.all([
      this.prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId, receiverId: otherUserId },
            { senderId: otherUserId, receiverId: userId },
          ],
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.session.findFirst({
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
    const blocked = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: senderId, blockedId: dto.receiverId },
          { blockerId: dto.receiverId, blockedId: senderId },
        ],
      },
    });
    if (blocked) {
      throw new ForbiddenException('You cannot message this user');
    }

    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      select: { fullName: true },
    });

    const message = await this.prisma.message.create({
      data: {
        senderId,
        receiverId: dto.receiverId,
        sessionId: dto.sessionId,
        body: dto.body.trim(),
      },
    });

    await this.prisma.notification.create({
      data: {
        userId: dto.receiverId,
        type: NotificationType.NEW_MESSAGE,
        title: `New message from ${sender?.fullName ?? 'a community member'}`,
        body: dto.body.slice(0, 80),
        referenceId: senderId,
      },
    });

    return serializeMessage(message);
  }
}
