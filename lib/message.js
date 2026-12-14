const qqBot_1 = require("./qqBot");
const utils_1 = require("./utils");
class Message {
    get self_id() {
        return this.bot.self_id;
    }
    constructor(bot, attrs) {
        this.bot = bot;
        this.sub_type = 'normal';
        const { message_reference, ...other_attrs } = attrs;
        Object.assign(this, other_attrs);
        if (message_reference)
            this.source = {
                id: message_reference.message_id,
                message_id: message_reference.message_id,
            };
    }
    get [Symbol.unscopables]() {
        return {
            bot: true
        };
    }
    toJSON() {
        return Object.fromEntries(Object.keys(this)
            .filter(key => {
            return typeof this[key] !== "function" && !(this[key] instanceof qqBot_1.QQBot);
        })
            .map(key => [key, this[key]]));
    }
}
exports.Message = Message;
(function (Message) {
    function parse(payload) {
        let template = payload.content || '';
        let message = [], extKv = {}, brief = '';
        // 1. 处理文字表情混排
        const regex = /("[^"]*?"|'[^']*?'|`[^`]*?`|“[^”]*?”|‘[^’]*?’|<[^>]+?>)/;
        if (payload.message_reference) {
            message.push({
                type: 'reply',
                id: payload.message_reference.message_id
            });
            brief += `<reply,id=${payload.message_reference.message_id}>`;
        }
        for (const item of payload?.message_scene?.ext ?? []) {
                const eqIndex = item.indexOf("=")
                if (eqIndex === -1) {
                    logger.warn(`${item} 非kv标准跳过`)
                    continue
                }
        
                const key = item.slice(0, eqIndex)
                const value = item.slice(eqIndex + 1)
                if (key === 'ref_msg_idx'){
                    message.push({
                        type: 'reply',
                        id: value
                    });
                    brief += `<reply,id=${value}>`;
                }
                extKv[key] = value
        }
        while (template.length) {
            const [match] = template.match(regex) || [];
            if (!match)
                break;
            const index = template.indexOf(match);
            const prevText = template.slice(0, index);
            if (prevText) {
                message.push({
                    type: 'text',
                    text: prevText
                });
                brief += prevText;
            }
            template = template.slice(index + match.length);
            if (match.startsWith('<')) {
                let [type, ...attrs] = match.slice(1, -1).split(',');
                if (type.startsWith('faceType')) {
                    type = 'face';
                    attrs = attrs.map((attr) => attr.replace('faceId', 'id'));
                }
                else if (type.startsWith('@')) {
                    if (type.startsWith('@!')) {
                        const id = type.slice(2);
                        type = 'at';
                        /*attrs = Object.entries(payload.mentions.find((u) => u.id === id) || {})
                            .map(([key, value]) => `${key === 'id' ? 'user_id' : key}=${value}`);*/
                        message.push({
                            type: 'at',
                            qq: id
                        });
                        brief += `<at,qq=${id}>`;
                    }
                    else if (type === '@everyone') {
                        type = 'at';
                        attrs = ['user_id=all'];
                    }
                }
                else if (/^[a-z]+:[0-9]+$/.test(type)) {
                    attrs = ['id=' + type.split(':')[1]];
                    type = 'face';
                }
                if ([
                    'text',
                    'face',
                    'at',
                    'image',
                    'video',
                    'audio',
                    'markdown',
                    'button',
                    'link',
                    'reply',
                    'ark',
                    'embed'
                ].includes(type)) {
                    message.push({
                        type,
                        ...Object.fromEntries(attrs.map((attr) => {
                            const [key, ...values] = attr.split('=');
                            return [key.toLowerCase(), (0, utils_1.trimQuote)(values.join('='))];
                        }))
                    });
                    brief += `<${type},${attrs.join(',')}>`;
                }
                else {
                    message.push({
                        type: 'text',
                        text: match
                    });
                }
            }
            else {
                message.push({
                    type: "text",
                    text: match
                });
                brief += match;
            }
        }
        if (template) {
            message.push({
                type: 'text',
                text: template
            });
            brief += template;
        }
        // 2. 将附件添加到消息中
        if (payload.attachments) {
            for (const attachment of payload.attachments) {
                let { content_type, ...data } = attachment;
                const [type] = content_type.split('/');
                if (!data.url.startsWith('http'))
                    data.url = `https://${data.url}`;

                data.file = data.url;
                if(data.voice_wav_url) data.file = data.voice_wav_url
                if (data.filename) {
                    data.name = data.filename;
                    delete data.filename;
                }
                message.push({
                    type,
                    ...data,
                });
                brief += `<${type},${Object.entries(data).map(([key, value]) => `${key}=${value}`).join(',')}>`;
            }
        }
        if (payload.mentions){
            for (const mention of payload.mentions || []) {
                if(mention.scope === 'all'){
                    message.push({
                        type: 'at',
                        user_id: 'all',
                        scope: 'all',
                        username: mention.username,
                        is_you: mention.is_you
                    })
                    brief += `<at,qq=all>`;
                } else{
                    message.push({
                        type: 'at',
                        user_id: mention.id,
                        scope: mention.scope,
                        nickname: mention.username || '未知',
                        username: mention.member_nickname || '未知',
                        card: mention.member_nickname || '未知',
                        role:  mention.member_role || '',
                        bot: mention.bot || false,
                        is_you: mention.is_you || false
                    });
                    brief += `<at,nickname=${mention.username || '未知'},card=${mention.member_nickname || '未知'},qq=${mention.id},role=${mention.member_role || 'memeber'},bot=${mention.bot || 'false'},is_you=${mention.is_you || 'false'}>`;
                }
            }
        }
        return { message, brief, extKv };
    }
    Message.parse = parse;
})(Message || (exports.Message = Message = {}));