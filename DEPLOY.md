# 如何分享 "Game Ops Insight" 给他人使用

如果您希望将这个工具分享给同事或朋友使用，主要有两种方式：**在线部署**（推荐）和 **发送源码**。

---

## 方式一：在线部署 (推荐 - 最方便) 🚀

通过 Vercel 免费部署，您可以获得一个专属网址。

### 第一步：准备代码仓库 (如未安装 Git 请先安装)
**前置条件**：您的电脑需要安装 Git。
*   如果没有，请去 [git-scm.com](https://git-scm.com/downloads) 下载并安装 (Windows 版一路下一步即可)。
*   安装完成后，**重启终端**。

**上传步骤** (参考您 GitHub 上的提示)：
打开项目文件夹 (`game-ops-insight`) 的终端，依次运行：
```bash
git init
git add .
git commit -m "First commit"
git branch -M main
git remote add origin https://github.com/Akisame-666/game-ops-insight.git
git push -u origin main
```

### 第二步：登录 Vercel 导入
    *   访问 [Vercel.com](https://vercel.com) 并使用 GitHub 账号登录。
    *   点击 **"Add new..."** -> **"Project"**。
    *   在列表中找到您刚才上传的 `game-ops-insight` 仓库，点击 **"Import"**。

3.  **配置环境变量 (关键!)** 🔑
    *   在 Vercel 的部署页面，找到 **Environment Variables** 区域。
    *   添加以下变量：
        *   **Key**: `GOOGLE_GENERATIVE_AI_API_KEY`
        *   **Value**: (填入您的 Gemini API Key)
    *   *(注：如果想让每个人用自己的Key，需修改代码增加Key输入框。目前最简单的是您提供 Key)*

4.  **点击 Deploy**
    *   等待约 1 分钟，构建完成后，Vercel 会生成一个访问链接。
    *   **把这个链接发给同事，他们就能访问使用了！**

---

## 方式二：发送源码 (本地运行) 💻

### 步骤：
1.  **打包代码**
    *   将整个 `game-ops-insight` 文件夹压缩为 `.zip`。
    *   **重要**：请**排除** `node_modules` 和 `.next` 文件夹（体积太大且无需传输）。

2.  **同事操作指南**
    *   解压文件夹。
    *   安装 Node.js。
    *   终端运行：`npm install` 然后 `npm run dev`。
    *   **配置 Key**：在根目录新建 `.env.local` 文件，填入：`GOOGLE_GENERATIVE_AI_API_KEY=你的KEY`。

---

## 常见问题
*   **数据保存**：Vercel 版的“历史记录”是临时的（Serverless 无持久存储），重新部署后数据会清空。如需长期保存需对接数据库。本地版历史记录存在本地文件。
*   **费用**：Vercel 个人版免费；Gemini API 目前有免费额度。
