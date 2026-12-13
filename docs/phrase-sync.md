# 短语进度同步

在 Supabase SQL Editor 执行 [建表脚本](../supabase/phrase-progress.sql)。启用电子邮件登录，将正式练习页 URL 加入 Authentication 的 Redirect URLs，并为个人使用配置允许登录的账号。若关闭新用户注册，需要先在 Authentication Users 中邀请该账号。站点上线前检查登录邮件发送与链接回跳。

在 GitHub Actions 的仓库变量配置 PHRASE_SYNC_URL 和 PHRASE_SYNC_KEY，后者使用 Supabase Publishable key。推送 studio/phrases 后，Pages 构建会读取这两个变量。本机可使用 NUXT_PUBLIC_PHRASE_SYNC_URL 和 NUXT_PUBLIC_PHRASE_SYNC_KEY。

登录后的作答保存到当前账号专用的浏览器存储。在线、回到页面或点击立即同步时上传。答题 ID 用于避免重复计数，数据库限制每个账号只读取和写入自己的记录。未登录的旧进度仍保存在原浏览器，迁移入口待接入。

用两个独立浏览器登录同一账号，分别答错、刷新、复习并重试同步。再登录不同账号检查数据隔离。
