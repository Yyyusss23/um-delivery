# Contributing Guide: "Task Queue" Workflow

We are using a **Task Queue (Grab-a-Ticket)** model. This means tasks are centralized, and any team member can "grab" a task when they are free.

## 🚀 How to Work

### 1. Pick a Task
1.  Open `BACKLOG.md`.
2.  Find a task in the **To Do** column.
3.  **Assign yourself** by writing your name next to it.
    *   *Example:* `- [ ] Build Login Page (@Ali)`

### 2. Create a Branch
Create a new branch for that specific task.
*   **Format:** `task/<id>-<short-description>`
*   *Example:* `git checkout -b task/101-login-page`

### 3. Code & Commit
*   Work **only** on the files relevant to your task.
*   Commit often: `git commit -m "feat: add form validation"`

### 4. Pull Request (PR)
1.  Push your branch: `git push origin task/101-login-page`.
2.  Open a PR on GitHub.
3.  **Link the task**: In the PR description, say "Closes Task #101".
4.  Ask a teammate to review.

### 5. Merge & Update
1.  Once merged, go to `BACKLOG.md`.
2.  Move the task to **Done** (Check the box `[x]`).

---

## 🚫 Rules to Avoid Conflicts

1.  **Don't touch the same file** as someone else if you can avoid it.
    *   Check `BACKLOG.md` to see what others are working on.
2.  **Pull `main` frequently.**
    *   Run `git pull origin main` every morning.
3.  **One task at a time.**
    *   Don't assign yourself 5 tasks. Finish one, then grab another.

## 🛠️ Tech Stack Reminders
*   **Java:** No `java.util.List` allowed! Use `MyLinkedList`.
*   **Frontend:** Tailwind CSS only.
*   **API:** All endpoints in `OrderController` etc. return JSON.
