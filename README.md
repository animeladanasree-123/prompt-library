# Prompt Library

A responsive Prompt Library web application to create, organize, search, and manage AI prompts.

## Features

- Add new prompts
- View saved prompts
- Edit existing prompts
- Delete prompts
- Search prompts by title or content
- Filter prompts by category
- Mark prompts as favorites
- Copy prompt text to clipboard
- Sort prompts
- Responsive design for desktop and mobile
- Store prompt data using IndexedDB

## Technologies Used

- HTML5
- CSS3
- JavaScript
- IndexedDB (browser database)

## Project Structure

Prompt-Library/
│
├── index.html
├── style.css
├── script.js
└── README.md

## How to Run the Project

1. Download or extract the project folder.
2. Open the folder in Visual Studio Code.
3. Make sure all four files are in the same folder.
4. Install the Live Server extension if it is not already installed.
5. Right-click `index.html`.
6. Select **Open with Live Server**.
7. The Prompt Library application will open in your browser.

## Database

This project uses IndexedDB, a built-in browser database, to store prompt information.

Prompts remain saved in the same browser on the same device, even after refreshing the page.

**Note:** Data is stored locally. It is not automatically synchronized across different browsers or devices.

## Usage

1. Click **Add Prompt** to create a new prompt.
2. Enter the title, category, description, and prompt text.
3. Click **Save Prompt**.
4. Use the search bar to find prompts.
5. Use category filters to organize prompts.
6. Mark important prompts as favorites.
7. Edit, delete, or copy prompts whenever needed.

## Expected Outcome

A clean, responsive, and user-friendly Prompt Library that allows users to manage and organize prompts efficiently.

---

Created as part of the Vinix Internship Task 2.