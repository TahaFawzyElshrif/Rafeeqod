// Import
import { getAIresponse, SET_UPDATE_HFToken } from "./general_script_controller.js";
/////////////////////
// Main Scripts
////////////////////

// Global Variables 

// ON OPEN CODE
updateAuthUI(); // first at opening

/////////////////////
// Module listeners
////////////////////

document.getElementById("submit_button").addEventListener("click", function (event) {
    send();
    document.getElementById("chat_input").value = '';
});

document.getElementById("chat_input").addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        event.preventDefault();
        send();
        document.getElementById("chat_input").value = '';
    }
});

document.getElementById("menu_btn").addEventListener("click", async () => {
    await SET_UPDATE_HFToken();
});


/////////////////////
// Functions 
////////////////////
// Set Chat ID
function make_chat_id() {
    const id = Math.floor(Math.random() * (999999 - 100000 + 1)) + 100000;
    return id;
}

window.chat_id = String(make_chat_id());
// Core 
async function send() {


    const middle_main_box = document.getElementById("middle_main_box");
    const chat_input = document.getElementById("chat_input");
    const entered_text = chat_input.value;
    chat_input.value = ""; // clean the textbox

    // remove intial_elements
    if (document.getElementById("intial_elements") !== null) {
        middle_main_box.innerHTML = '';
    }

    send_widget_message(entered_text, false, middle_main_box, false);

    await getAIresponse(entered_text, middle_main_box,document,send_widget_message);

 
}



// Helper
export function changeButtonToLoading() {
    const submitButton = document.getElementById('submit_button');
    submitButton.disabled = true;
    submitButton.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
    `;
}
export function changeButtonToDefault() {
    const submitButton = document.getElementById('submit_button');
    submitButton.disabled = false;
    submitButton.innerHTML = ' <i class="bi bi-send"></i>';
}
export function updateAuthUI() {
    if (window.current_jwt && window.current_uid ) {
        changeButtonToDefault();
    } else {
        changeButtonToLoading();
    }
}
function send_widget_message(msg, chat_ai, middle_main_box, is_error, is_final_response_ai = false) {// chat_ai: true if the message is from the AI, false if it's from the user. is_error: true if the message is an error message, false otherwise.
    if (!is_error) {
        var dir_box = chat_ai ? "justify-content: flex-start;" : "justify-content: flex-end;";
        var ico_img = chat_ai ? '<i class="bi bi-robot"></i>' : '<i class="bi bi-person"></i>';

        // API errors and malformed responses can leave msg missing or non-text.
        // Normalize it before passing it to marked so rendering can't mask the original error.
        const markdownText = typeof msg === "string" ? msg : String(msg ?? "");
        const markedApi = window.marked;
        const rawHTML = markedApi?.parse
            ? markedApi.parse(markdownText)
            : markdownText.replace(/[&<>"']/g, (character) => ({
                "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
            })[character]);

        // For (Security)
        const cleanHTML = DOMPurify.sanitize(rawHTML);

        middle_main_box.innerHTML += `<div class="msg_row" style="${dir_box}">
                    <div class="msg_box">
                        ${ico_img}
                        ${cleanHTML}
                    </div>
                </div>`;

        if (is_final_response_ai && chat_ai) {
            setPDFDownloadButton(middle_main_box, cleanHTML);
        }
    } else {
        var dir_box = "justify-content: center;";
        const safeMessage = String(msg ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
        middle_main_box.innerHTML += `<div class="msg_row" style="${dir_box};">
                    <div class="msg_box" style="background-color: #e6585844;">
                        ${safeMessage}
                    </div>
                </div>`;
    }


}


function setPDFDownloadButton(middle_main_box, text) {
    middle_main_box.innerHTML += `
        <br>
        <br>
        <div style="position: relative;">
            
            <!-- your message content here -->

            <button id="PDF"
            class="btn btn-light shadow-sm rounded-circle p-1"
            style="
                position: absolute;
                bottom: 6px;
                left: 6px;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10;
                background-color: #523437;
                color: white;
                border: none;
            ">
            <i class="bi bi-file-earmark-pdf text-danger" style="font-size: 14px;"></i>
            </button>

        </div>
    `;
    const btn = document.getElementById("PDF");

    btn.addEventListener("mouseenter", () => {
    btn.style.transform = "scale(1.1)";
    btn.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)";
    });

    btn.addEventListener("mouseleave", () => {
    btn.style.transform = "scale(1)";
    btn.style.boxShadow = "0 1px 4px rgba(0,0,0,0.1)";
    });

    btn.addEventListener("click", function (event) {
        downloadMarkdownAsPDF(text);
        console.log("PDF Downloaded");

    });
}

function downloadMarkdownAsPDF(markdownText, fileName = "conversation.pdf") {
    // 1) Convert Markdown → HTML
    marked.setOptions({
        breaks: true
    });
    const htmlContent = window.marked?.parse
        ? window.marked.parse(typeof markdownText === "string" ? markdownText : String(markdownText ?? ""))
        : String(markdownText ?? "");

    // 2) Create temporary container
    const element = document.createElement("div");
    element.innerHTML = htmlContent;

    // preserve markdown spacing + line breaks
    element.style.padding = "20px";
    element.style.fontFamily = "Tahoma, Arial, sans-serif";
    element.style.direction = "rtl";
    element.style.textAlign = "right";

    // important fix for spacing issues
    element.style.whiteSpace = "pre-wrap";
    element.style.lineHeight = "1.8";

    // Optional: improve readability for Arabic
    element.style.lineHeight = "1.8";

    element.style.color = "#000";
    element.style.background = "#fff";
    element.style.whiteSpace = "normal"; // بدل pre-wrap


    document.body.appendChild(element);

    // 4) PDF options
    const opt = {
        margin: 0.5,
        filename: fileName,
        image: { type: "png" },
        html2canvas: {
            scale: 3,
            useCORS: true,
            backgroundColor: "#ffffff",
            // يشيل ستايلات موقعك من النسخة اللي بيتاخدلها الصورة
            onclone: (doc) =>
                doc.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => n.remove())
        },
        jsPDF: {
            unit: "in",
            format: "a4",
            orientation: "portrait"
        }
    };

    html2pdf()
        .set(opt)
        .from(element)
        .save()
        .then(() => {
            document.body.removeChild(element);
        });
}
