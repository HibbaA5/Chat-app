# Painting Guide

Live demo: Replace this line with the Vercel production URL after deployment.

Painting Guide is an AI tutor for learning brushwork, composition and color mixing. The coastal banner is an AI generated reference painting. Choose a lesson based on the banner or describe your own project.

## Task 4 features

1. The system prompt in index.js asks Gemini to tailor advice to the student's materials, medium and experience.
2. MongoDB stores each question, reply and model. The server includes the latest 20 exchanges in chronological order when asking Gemini for the next answer.
3. The dropdown in views/home.ejs switches between Gemini 3.5 Flash Lite and Gemini 3.8 Flash. Availability depends on the Google project.

New lesson clears the browser's conversation cookie. It does not delete the stored records. The cookie lasts 30 days. This classroom app has no login or usage limits. Avoid personal information and monitor API usage.

## Technology

Node.js, Express, EJS, Mongoose, MongoDB Atlas, Vercel AI SDK, Google Gemini and Vercel. Adapted from the [course starter](https://github.com/saqibbedar/WAD-324-TA/tree/main/Session-4/ai-app).

## Environment variables

* MONGO_URI
* GOOGLE_GENERATIVE_AI_API_KEY

## Local setup

1. Install Node.js 24. Open the chat-app folder containing package.json in VS Code.
2. Run each command separately in the PowerShell terminal.

```powershell
npm ci
npm test
Copy-Item .env.example .env
```

Only run the copy command the first time, before entering credentials. The tests simulate both services.
3. Open .env and fill in the MongoDB connection string and Gemini key. Use a dedicated database such as paintingguide. Allow your computer's IP in Atlas. Save the file.
4. Run `npm start` and open http://localhost:3002.
5. Ask “I only have blue and white acrylic paint. How can I paint waves?” Switch models and ask “Which two colors did I say I have?” Refresh to confirm the messages persist.

## GitHub and Vercel

Create an empty chat-app repository in the student's GitHub account. If working from another account, accept a collaborator invitation first. Run each command separately from the extracted chat-app folder. Replace USERNAME with the repository owner's username.

```powershell
git init
git add .gitignore .env.example index.js check.mjs package.json package-lock.json README.md views/home.ejs public/coast.png
git status
```

Confirm .env and node_modules are absent from the staged files.

```powershell
git commit -m "Build Painting Guide AI tutor"
git branch -M main
git remote add origin https://github.com/USERNAME/chat-app.git
git push -u origin main
```

Import the repository into a new Vercel Express project. Leave the root at ./ and set both environment variables privately. Configure Atlas access for the deployment. Deploy and test the live site. Add the production link at the top of this README and save.

```powershell
git add README.md
git commit -m "Add Painting Guide live URL"
git push
```

Submit the production link in the course sheet.
