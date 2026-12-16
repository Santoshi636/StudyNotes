# 📚 StudyNote – Smart Student Notes Management System

**StudyNote** is a full-stack web-based student note management application integrated with a Microsoft Edge browser extension. It helps students create, organize, manage and save their study notes while watching YouTube lectures or browsing educational websites.

The main goal of StudyNote is to make learning easier by providing a centralized platform where students can capture important information, organize lecture notes and access their saved study materials anytime.

---

## 🚀 Features

### 1. User Authentication
- User registration and login.
- Secure authentication using tokens.
- Personalized user dashboard.
- Logout functionality.

### 2. Notes Management
- Create, edit and delete notes.
- Organize notes by subjects.
- Save and access notes from the dashboard.
- Rich-text note editor.
- Support for headings, bold, italic and underline formatting.
- Bulleted and numbered lists.
- Tables, images and task lists.

### 3. YouTube Lecture Notes
- Save notes associated with YouTube lectures.
- Store YouTube video URLs with notes.
- Add timestamps to important lecture points.
- Capture screenshots from YouTube videos.
- Access saved lecture notes through the website.

### 4. Microsoft Edge Browser Extension
- Floating note-taking panel.
- Works across websites.
- Draggable floating interface.
- Minimize, restore and close options.
- Light and dark modes.
- Rich-text editor.
- Capture screenshots of the current YouTube video.
- Add captions and timestamps.
- Voice dictation support.
- View saved notes directly on the website.

### 5. User Interface
- Modern purple-and-white theme.
- Light and dark mode.
- Easy-to-use dashboard.
- Responsive web interface.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML, CSS, JavaScript | Frontend and browser extension |
| React.js | Website user interface |
| Node.js | Backend runtime |
| Express.js | Backend framework |
| MongoDB Atlas | Database |
| Mongoose | Database management |
| Tiptap | Rich-text editor |
| Microsoft Edge Extension API | Browser extension functionality |
| Vite | Frontend development and build tool |

---

## 📂 Project Structure

```text
StudyNote/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── extension/
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   ├── popup.html
│   ├── popup.js
│   └── styles.css
│
└── README.md
```

*Note: Adjust the folder and file names according to your actual project structure.*

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js
- MongoDB Atlas account
- Microsoft Edge browser
- Code editor (Visual Studio Code recommended)

### Step 1: Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the project directory:

```bash
cd StudyNote
```

### Step 2: Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend server:

```bash
npm start
```

### Step 3: Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local development URL displayed in your terminal.

### Step 4: Install Microsoft Edge Extension

1. Open Microsoft Edge.
2. Navigate to `edge://extensions/`.
3. Enable Developer Mode.
4. Select **Load unpacked**.
5. Select the extension folder.
6. The StudyNote extension will be available in your browser.

---

## 📖 How to Use StudyNote

1. Register or log in to your StudyNote account.
2. Open the dashboard.
3. Create a new note or start taking YouTube lecture notes.
4. Use the rich-text editor to organize your study material.
5. Install the Edge extension for quick note-taking while browsing.
6. Capture important video screenshots and add timestamps.
7. Save your notes.
8. Access and manage your saved notes from the website dashboard.

---

## 🎯 Project Objectives

- To develop a centralized platform for managing student notes.
- To simplify note-taking during online lectures.
- To integrate browser-based note-taking functionality.
- To improve students' learning and revision experience.
- To provide easy access to organized study materials.

---

## 🔮 Future Enhancements

- Mobile application for Android and iOS.
- AI-powered note summarization.
- Automatic generation of quizzes from notes.
- AI-based flashcard generation.
- Cloud synchronization and backup improvements.
- PDF export and download functionality.
- Smart search across saved notes.

---

## 🎓 Project Information

| Detail | Description |
|---|---|
| Project Name | StudyNote |
| Project Type | Full-Stack Web Application |
| Additional Component | Microsoft Edge Browser Extension |
| Project Domain | Web Development |
| Degree | Bachelor of Science in Information Technology (BSc IT) |
| Database | MongoDB Atlas |

---

## 👩‍💻 Developed For

**BSc Information Technology – Academic Project**

StudyNote aims to make digital learning and educational note management more organized, accessible and efficient.

---

**Made with ❤️ for Students, by Students.**