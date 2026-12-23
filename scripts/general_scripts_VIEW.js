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


async function downloadMarkdownAsPDF(markdownText, fileName = "conversation.pdf") {
    const element = document.createElement("div");
    element.className = "pdf-doc";
    element.dir = "rtl";
    element.lang = "ar";

    element.innerHTML = `
    <style>
      .pdf-doc, .pdf-doc * {
        letter-spacing: 0 !important;   /* أهم سطر: بيمنع تقطيع وتداخل العربي */
        word-spacing: normal !important;
        font-family: Tahoma, Arial, sans-serif !important;
      }
      .pdf-doc { width: 690px; color: #000; background: #fff; text-align: right;
                 font-size: 14px; line-height: 1.9; }
      .pdf-doc h1 { font-size: 24px; font-weight: bold; margin: 16px 0 8px; }
      .pdf-doc h2 { font-size: 20px; font-weight: bold; margin: 14px 0 8px; }
      .pdf-doc h3 { font-size: 17px; font-weight: bold; margin: 12px 0 6px; }
      .pdf-doc p  { margin: 0 0 10px; }
      .pdf-doc ul { list-style: disc; padding-right: 24px; margin: 0 0 10px; }
      .pdf-doc ol { list-style: decimal; padding-right: 24px; margin: 0 0 10px; }
      .pdf-doc strong { font-weight: bold; }
      .pdf-doc pre { direction: ltr; text-align: left; background: #f4f4f4;
                     padding: 10px; white-space: pre-wrap; }
      .pdf-doc pre, .pdf-doc pre * { font-family: Consolas, monospace !important; }
      .pdf-doc table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
      .pdf-doc th, .pdf-doc td { border: 1px solid #999; padding: 6px; }
    </style>
    ${window.marked.parse(String(markdownText ?? ""), { breaks: true })}`;

    await document.fonts.ready;

    await html2pdf()
        .set({
            margin: 0.5,
            filename: fileName,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff",
                // يشيل ستايلات الموقع ويسيب ستايلات الـ PDF
                onclone: (doc) =>
                    doc.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => {
                        if (!n.closest(".pdf-doc")) n.remove();
                    })
            },
            jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
            pagebreak: { mode: ["css", "legacy"], avoid: ["tr", "li", "h1", "h2", "h3", "p"] }
        })
        .from(element)
        .save();
}