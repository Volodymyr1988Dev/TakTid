import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import 'dotenv/config';
import { LessThanOrEqual, Repository } from 'typeorm';
import { User, Session } from '../entities';
import { safeMs } from '../utils/safeMs';
import { AuthUser } from '../types/index';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    private readonly jwtService: JwtService,
  ) {}
  /*
  async createForUser(user: User): Promise<Session> {
    const payload = {
      userId: user.id,
      email: user.email,
    };

    const accessOptions: JwtSignOptions = {
      secret: process.env.SECRET,
      expiresIn: process.env.EXPIRES_AT as JwtSignOptions['expiresIn'],
    };

    const accessToken = this.jwtService.sign(payload, accessOptions);

    const decodedAccess =
      this.jwtService.decode<{ exp?: number }>(accessToken);

    const accessExpiresAt = decodedAccess?.exp
      ? new Date(decodedAccess.exp * 1000)
      //: new Date(Date.now() + safeMs('30m'));
      : new Date(
          Date.now() +
            safeMs(process.env.EXPIRES_AT ?? '30m'),
        );

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.SECRET,
      expiresIn:
        process.env.REFRESH_TOKEN_EXPIRES_IN as JwtSignOptions['expiresIn'],
    });

    const decodedRefresh =
      this.jwtService.decode<{ exp?: number }>(refreshToken);

    const refreshExpiresAt = decodedRefresh?.exp
      ? new Date(decodedRefresh.exp * 1000)
      //: new Date(Date.now() + safeMs('30d'));
      : new Date(
          Date.now() +
            safeMs(
              process.env.REFRESH_TOKEN_EXPIRES_IN ?? '30d',
            ),
        );

    const session = this.sessionRepository.create({
      user,
      token: accessToken,
      refresh_token: refreshToken,
      access_token_expires_at: accessExpiresAt,
      refresh_token_expires_at: refreshExpiresAt,
      lastActivityAt: new Date(),
    });

    return this.sessionRepository.save(session);
  }*/

    async createForUser(user: User): Promise<Session> {
      const payload = {
        userId: user.id,
        email: user.email,
      };

      const accessToken = this.jwtService.sign(payload, {
        secret: process.env.SECRET,
        expiresIn: (process.env.EXPIRES_AT ?? '30m') as JwtSignOptions['expiresIn'],
      });

      const refreshToken = this.jwtService.sign(payload, {
        secret: process.env.SECRET,
        expiresIn: (
          process.env.REFRESH_TOKEN_EXPIRES_IN ?? '30d'
        ) as JwtSignOptions['expiresIn'],
      });

      const accessExpiresAt = this.getTokenExpiration(
        accessToken,
        process.env.EXPIRES_AT ?? '30m',
      );

      const refreshExpiresAt = this.getTokenExpiration(
        refreshToken,
        process.env.REFRESH_TOKEN_EXPIRES_IN ?? '30d',
      );

      const session = this.sessionRepository.create({
        user,
        token: accessToken,
        refresh_token: refreshToken,

        access_token_expires_at: accessExpiresAt,
        refresh_token_expires_at: refreshExpiresAt,

        // Підтримуємо старе поле в узгодженому стані.
        expires_at: refreshExpiresAt,

        previous_refresh_token: null,
        previous_refresh_token_valid_until: null,

        lastActivityAt: new Date(),
      });

      return this.sessionRepository.save(session);
    }

  async findByToken(token: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { token },
      relations: ['user'],
    });
  }

  async save(session: Session): Promise<Session> {
    return this.sessionRepository.save(session);
  }

  async removeByRefreshToken(refreshToken: string) : Promise<void> {
    await this.sessionRepository.delete({
      refresh_token: refreshToken,
    });
  }

  async cleanupExpiredSessions(): Promise<void> {
    const now = new Date();
    const result = await this.sessionRepository.delete({
        refresh_token_expires_at:
          LessThanOrEqual(now),
      });

    console.log(
      `🧹 Expired sessions deleted: ${result.affected ?? 0}`,
    );
  }
  /*
  async refreshSession(session: Session): Promise<Session> {
    const now = new Date();
    if (
      !session.refresh_token_expires_at ||
      session.refresh_token_expires_at <= now
    ) {
      throw new Error(
        'Refresh token session has expired',
      );
    }
    const payload = {
      userId: session.user.id,
      email: session.user.email,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.SECRET,
      expiresIn: process.env.EXPIRES_AT as JwtSignOptions['expiresIn'],
    });

    const decodedAccess =
      this.jwtService.decode<{ exp?: number }>(accessToken);

    const accessExpiresAt = decodedAccess?.exp
      ? new Date(decodedAccess.exp * 1000)
      //: new Date(Date.now() + safeMs('30m'));
      : new Date(
          Date.now() +
            safeMs(process.env.EXPIRES_AT ?? '30m'),
        );
    session.token = accessToken;
    //session.refresh_token = refreshToken;

    session.access_token_expires_at = accessExpiresAt;

    session.lastActivityAt = now; //new Date();

    return this.sessionRepository.save(session);
  }*/

  async refreshSession(
    session: Session,
    repository: Repository<Session> = this.sessionRepository,
  ): Promise<Session> {
    const now = new Date();

    if (
      !session.refresh_token ||
      !session.refresh_token_expires_at ||
      session.refresh_token_expires_at <= now
    ) {
      throw new Error('Refresh token session has expired');
    }

    const payload = {
      userId: session.user.id,
      email: session.user.email,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.SECRET,
      expiresIn: (process.env.EXPIRES_AT ?? '30m') as JwtSignOptions['expiresIn'],
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.SECRET,
      expiresIn: (
        process.env.REFRESH_TOKEN_EXPIRES_IN ?? '30d'
      ) as JwtSignOptions['expiresIn'],
    });

    const accessExpiresAt = this.getTokenExpiration(
      accessToken,
      process.env.EXPIRES_AT ?? '30m',
    );

    const refreshExpiresAt = this.getTokenExpiration(
      refreshToken,
      process.env.REFRESH_TOKEN_EXPIRES_IN ?? '30d',
    );

    // Попередній токен буде прийматися ще 30 секунд.
    session.previous_refresh_token = session.refresh_token;
    session.previous_refresh_token_valid_until = new Date(
      now.getTime() + 30_000,
    );

    session.token = accessToken;
    session.refresh_token = refreshToken;

    session.access_token_expires_at = accessExpiresAt;
    session.refresh_token_expires_at = refreshExpiresAt;

    // Старе поле синхронізуємо з новим refresh token.
    session.expires_at = refreshExpiresAt;

    session.lastActivityAt = now;

    return repository.save(session);
  }

  async cleanupInactiveSessions(): Promise<void> {
    const maxIdle = safeMs(process.env.CLEAN_SESSION_IDLE ?? '30d');

    const idleDate = new Date(Date.now() - maxIdle);

    const result =
      await this.sessionRepository
        .createQueryBuilder()
        .delete()
        .from(Session)
        .where(
          '"lastActivityAt" < :idleDate',
          { idleDate },
        )
        .execute();

    console.log(`💤 Inactive sessions deleted: ${result.affected ?? 0}`);
  }
  /*
  async refreshByRefreshToken(refreshToken: string): Promise<Session | null> {
    try {
      const decoded = this.jwtService.verify<{ userId: string; email: string; exp?: number; }>(
        refreshToken,
        {
          secret: process.env.SECRET,
        },
      );
      console.log(
        'REFRESH JWT VALID',
        {
          userId: decoded.userId,
          exp: decoded.exp
            ? new Date(decoded.exp * 1000)
            : null,
        },
      );

      const session = await this.sessionRepository.findOne({
        where: { refresh_token: refreshToken },
        relations: ['user'],
      });

       console.log(
          'SESSION FOUND:',
          Boolean(session),
        );

      if (!session) {
        return null;
      }

      if (session.user.id !== decoded.userId) {
        console.log(
        'REFRESH USER ID MISMATCH',
      );

        return null;
      }
      if (
        !session.refresh_token_expires_at ||
        session.refresh_token_expires_at <=
          new Date()
      ) {
         console.log(
        'REFRESH TOKEN EXPIRED IN DB',
      );
        await this.removeByRefreshToken(
          refreshToken,
        );

        return null;
      }

      return await this.refreshSession(
        session,
      );
    } catch (error) {
      console.error(
      'REFRESH TOKEN VERIFY ERROR:',
      error,
    );
    return null;
    }
  }*/

  async refreshByRefreshToken(
    refreshToken: string,
  ): Promise<Session | null> {
    let decoded: {
      userId: string;
      email: string;
      exp?: number;
    };

    // Перевіряємо JWT окремо.
    // Неправильний або прострочений токен — null.
    try {
      decoded = this.jwtService.verify(refreshToken, {
        secret: process.env.SECRET,
      });
    } catch (error) {
      console.warn('Invalid refresh JWT:', error);
      return null;
    }

    // Помилки БД тут не перехоплюємо:
    // вони не повинні маскуватися під неправильний токен.
    return this.sessionRepository.manager.transaction(
      async (manager) => {
        const repository = manager.getRepository(Session);

        const session = await repository
          .createQueryBuilder('session')
          .leftJoinAndSelect('session.user', 'user')
          .setLock('pessimistic_write', undefined, ['session'])
          .where(
            'session.refresh_token = :refreshToken',
            { refreshToken },
          )
          .orWhere(
            'session.previous_refresh_token = :refreshToken',
            { refreshToken },
          )
          .getOne();

        if (!session) {
          return null;
        }

        if (
          !session.user ||
          session.user.id !== decoded.userId ||
          session.user.deletedAt
        ) {
          return null;
        }

        const now = new Date();

        if (
          !session.refresh_token_expires_at ||
          session.refresh_token_expires_at <= now
        ) {
          await repository.delete(session.id);
          return null;
        }

        // Запит прийшов зі старим токеном.
        // Повертаємо вже оновлену сесію без повторної ротації.
        if (session.previous_refresh_token === refreshToken) {
          if (
            session.previous_refresh_token_valid_until &&
            session.previous_refresh_token_valid_until > now
          ) {
            return session;
          }

          return null;
        }

        // Запит прийшов із поточним refresh token.
        if (session.refresh_token !== refreshToken) {
          return null;
        }

        return this.refreshSession(session, repository);
      },
    );
  }

  async findAll(): Promise<Session[]> {
    return this.sessionRepository.find({ relations: ['user'] });
  }

  async remove(id: string): Promise<void> {
    const result = await this.sessionRepository.delete(id);
    if (result.affected === 0) {
      throw new Error('Session not found');
    }
  }

  async removeAllByUser(userId: string): Promise<void> {
    await this.sessionRepository.softDelete({
      user: { id: userId },
    });
  }
  private getTokenExpiration(
    token: string,
    fallbackDuration: string,
  ): Date {
    const decoded = this.jwtService.decode<{ exp?: number }>(token);

    if (decoded?.exp) {
      return new Date(decoded.exp * 1000);
    }

    return new Date(Date.now() + safeMs(fallbackDuration));
  }
  public toAuthUser(user: User): AuthUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: user.isAdmin,
      CanCreateProjects: user.CanCreateProjects,
      SpecialCan: user.SpecialCan,
    };
  }
}
