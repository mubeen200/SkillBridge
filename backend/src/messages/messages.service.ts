import { ForbiddenException, Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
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
          otherUser: other,
          lastMessage: msg.body,
          lastMessageAt: msg.createdAt,
          session: msg.session,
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
    await this.prisma.message.updateMany({
      where: { senderId: otherUserId, receiverId: userId, isRead: false },
      data: { isRead: true },
    });

    return this.prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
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
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true } },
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

    return message;
  }
}
