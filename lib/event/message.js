const message_1 = require("../message");
class PrivateMessageEvent extends message_1.Message {
    constructor(bot, sub_type, payload) {
        super(bot, payload);
        this.message_type = 'private';
        this.sub_type = sub_type;
        this.raw = payload.raw;
    }
    async recall() {
        if (this.sub_type === 'direct')
            return this.bot.recallDirectMessage(this.guild_id, this.message_id);
    }
    async reply(message) {
        return this.sub_type === 'direct' ?
            this.bot.sendDirectMessage(this.guild_id, message, this) :
            this.bot.sendPrivateMessage(this.user_id, message, this);
    }
}
exports.PrivateMessageEvent = PrivateMessageEvent;
class GroupMessageEvent extends message_1.Message {
    constructor(bot, payload) {
        super(bot, payload);
        this.group_id = payload.group_id;
        this.group_unionid = payload.union_group_openid
        this.message_type = 'group';
        this.mentions = payload.mentions;
        this.raw = payload.raw;
    }
    async reply(message) {
        return this.bot.sendGroupMessage(this.group_id, message, this);
    }
}
exports.GroupMessageEvent = GroupMessageEvent;
class GuildMessageEvent extends message_1.Message {
    constructor(bot, payload) {
        super(bot, payload);
        this.message_type = 'guild';
        this.raw = payload.raw;
    }
    /**
     * 将该消息设置为公告
     */
    async asAnnounce() {
        return this.bot.setChannelAnnounce(this.guild_id, this.channel_id, this.id);
    }
    /**
     * 置顶消息
     */
    async pin() {
        return this.bot.pinChannelMessage(this.channel_id, this.id);
    }
    /**
     * 撤回消息
     * @param hidetip {boolean} 是否隐藏提示
     */
    recall(hidetip) {
        return this.bot.recallGuildMessage(this.channel_id, this.message_id, hidetip);
    }
    /**
     * 回复消息
     * @param message {Sendable} 回复内容
     */
    async reply(message) {
        return this.bot.sendGuildMessage(this.channel_id, message, this);
    }
    /**
     * 消息表态
     * @param type {1|2} 表情类型
     * @param id {`${number}`} 表态表情id
     */
    async reaction(type, id) {
        return this.bot.reactionGuildMessage(this.channel_id, this.message_id, type, id);
    }
    /**
     * 删除消息表态
     * @param type {1|2} 表情类型
     * @param id {`${number}`} 表态表情id
     */
    async deleteReaction(type, id) {
        return this.bot.deleteGuildMessageReaction(this.channel_id, this.message_id, type, id);
    }
    /**
     * 获取表态用户列表
     * @param type {1|2} 表情类型
     * @param id {`${number}`} 表态表情id
     */
    async getReactionMembers(type, id) {
        return this.bot.getGuildMessageReactionMembers(this.channel_id, this.message_id, type, id);
    }
}
exports.GuildMessageEvent = GuildMessageEvent;
var MessageEvent;
(function (MessageEvent) {
    MessageEvent.parse = function (event, payload) {
        if(payload.content) this.removeAt(payload);
        const { message, brief, extKv } = message_1.Message.parse.call(this, payload);
        
        let messageEvent;
        switch (event) {
            case 'message.private.friend':
                Object.assign(payload, {
                    user_id: payload.author?.id,
                    message_id: payload.id,
                    message,
                    raw_message: brief,
                    extKv,
                    sender: {
                        user_id: payload.author?.id,
                        user_name: payload.author?.username,
                        nickname: payload.author?.username,
                        bot: payload.author?.bot,
                        avatar: payload.author?.avatar,
                        user_openid: payload.author?.user_openid,
                        union_openid: payload.author?.union_openid,
                    },
                    timestamp: new Date(payload.timestamp).getTime() / 1000,
                });
                messageEvent = new PrivateMessageEvent(this, 'friend', payload);
                if(payload.log) this.logger.info(`recv from [U:${payload.sender.nickname}(${payload.user_id})]: ${payload.raw_message}`);
                break;
            case 'message.group':
                Object.assign(payload, {
                    user_id: payload.author?.id,
                    message_id: payload.id,
                    message,
                    raw_message: brief,
                    extKv,
                    sender: {
                        user_id: payload.author?.id,
                        // 官方文档GroupUser定义username=用户昵称、member_nickname=群内昵称：
                        // 群昵称(card)优先member_nickname，未下发时回退username保持上游行为；
                        // 用户昵称(nickname)优先nickname字段，回退username
                        card: payload.author?.member_nickname || payload.author?.username,
                        user_name: payload.author?.username,
                        nickname: payload.author?.nickname || payload.author?.username,
                        bot: payload.author?.bot,
                        avatar: payload.author?.avatar,
                        role: payload.author?.member_role,
                        user_openid: payload.author?.member_openid,
                        union_openid: payload.author?.union_openid,
                    },
                    timestamp: new Date(payload.timestamp).getTime() / 1000,
                });
                messageEvent = new GroupMessageEvent(this, payload);
                if(payload.log) this.logger.info(`recv from [G:(${payload.group_id}),U:${payload.sender.nickname}(${payload.user_id})]: ${payload.raw_message}`);
                break;
            case 'message.guild':
                Object.assign(payload, {
                    user_id: payload.author?.id,
                    message_id: payload.id,
                    message,
                    raw_message: brief,
                    sender: {
                        user_id: payload.author?.id,
                        user_name: payload.author?.username,
                        nickname: payload.author?.username,
                        card: payload.member?.nick,
                        avatar: payload.author?.avatar,
                        bot: payload.author?.bot,
                        permissions: ['normal'].concat(payload.member?.roles || []),
                        union_openid: payload.author?.union_openid,
                    },
                    timestamp: new Date(payload.timestamp).getTime() / 1000,
                });
                messageEvent = new GuildMessageEvent(this, payload);
                if(payload.log) this.logger.info(`recv from Guild(${payload.guild_id})Channel(${payload.channel_id}): ${payload.raw_message}`);
                break;
            case 'message.private.direct':
                Object.assign(payload, {
                    user_id: payload.author?.id,
                    message_id: payload.id,
                    message,
                    raw_message: brief,
                    sender: {
                        user_id: payload.author?.id,
                        user_name: payload.author?.username,
                        nickname: payload.author?.username,
                        avatar: payload.author?.avatar,
                        bot: payload.author?.bot,
                        permissions: ['normal'].concat(payload.member?.roles || []),
                        union_openid: payload.author?.union_openid,
                    },
                    timestamp: new Date(payload.timestamp).getTime() / 1000,
                });
                messageEvent = new PrivateMessageEvent(this, 'direct', payload);
                if(payload.log) this.logger.info(`recv from Direct(${payload.guild_id}): ${payload.raw_message}`);
                break;
        }
        return messageEvent;
    };
})(MessageEvent || (exports.MessageEvent = MessageEvent = {}));
