// Import
import { getAIresponse, SET_UPDATE_HFToken } from "./general_script_controller.js";
import { toCanvas } from "html-to-image";
import { jsPDF } from "jspdf";
import { marked } from "marked";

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

        const messageRow = document.createElement("div");
        messageRow.className = "msg_row";
        messageRow.style.cssText = dir_box;

        const messageBox = document.createElement("div");
        messageBox.className = "msg_box";
        messageBox.innerHTML = `${ico_img}${cleanHTML}`;
        messageRow.appendChild(messageBox);
        middle_main_box.appendChild(messageRow);

        if (is_final_response_ai && chat_ai) {
            setPDFDownloadButton(middle_main_box);
        }
    } else {
        var dir_box = "justify-content: center;";
        const safeMessage = String(msg ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
        const messageRow = document.createElement("div");
        messageRow.className = "msg_row";
        messageRow.style.cssText = dir_box;

        const messageBox = document.createElement("div");
        messageBox.className = "msg_box";
        messageBox.style.backgroundColor = "#e6585844";
        messageBox.textContent = safeMessage;
        messageRow.appendChild(messageBox);
        middle_main_box.appendChild(messageRow);
    }
}


function setPDFDownloadButton(middle_main_box) {
    if (middle_main_box.querySelector(".pdf-download-button")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "pdf-download-button btn btn-light shadow-sm rounded-circle p-1";
    button.setAttribute("aria-label", "Download conversation as PDF");
    button.title = "Download conversation as PDF";
    button.style.cssText = "position:sticky; bottom:6px; align-self:flex-start; margin:8px 0 8px 6px; width:36px; height:36px; display:flex; align-items:center; justify-content:center; z-index:10; background-color:#523437; color:white; border:none;";
    button.innerHTML = '<i class="bi bi-file-earmark-pdf text-danger" style="font-size:14px;"></i>';

    button.addEventListener("mouseenter", () => {
        button.style.transform = "scale(1.1)";
        button.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)";
    });
    button.addEventListener("mouseleave", () => {
        button.style.transform = "scale(1)";
        button.style.boxShadow = "0 1px 4px rgba(0,0,0,0.1)";
    });
    button.addEventListener("click", async () => {
        const aiMessages = Array.from(middle_main_box.querySelectorAll(".msg_row"))
            .filter((row) => row.style.justifyContent === "flex-start")
            .map((row) => row.querySelector(".msg_box"))
            .filter(Boolean)
            .map((box) => {
                const content = box.cloneNode(true);
                content.querySelectorAll("i.bi-robot, i.bi-person").forEach((icon) => icon.remove());
                return content.innerHTML;
            });

        if (!aiMessages.length) return;
        button.disabled = true;
        try {
            await downloadMarkdownAsPDF(aiMessages.join("<hr>"), "conversation.pdf", true);
        } catch (error) {
            console.error("Failed to download conversation PDF:", error);
        } finally {
            button.disabled = false;
        }
    });

    middle_main_box.appendChild(button);
}



async function downloadMarkdownAsPDF(markdownText, fileName = "conversation.pdf", isHTML = false) {
    // wrapper بره الشاشة، والمحتوى نفسه جواه
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position:fixed;top:0;left:-10000px;";
    wrapper.innerHTML = `
    <style>
      .pdf-doc { width:690px; direction:rtl; text-align:right; color:#000; background:#fff;
                 font-family:Tahoma,Arial,sans-serif; font-size:14px; line-height:1.9; }
      .pdf-doc > * { margin:0; background:#fff; }
      .pdf-doc h1 { font-size:24px; font-weight:bold; }
      .pdf-doc h2 { font-size:20px; font-weight:bold; }
      .pdf-doc h3 { font-size:17px; font-weight:bold; }
      .pdf-doc ul { list-style:disc; padding-right:24px; }
      .pdf-doc ol { list-style:decimal; padding-right:24px; }
      .pdf-doc pre { direction:ltr; text-align:left; white-space:pre-wrap; background:#f4f4f4; padding:10px; }
      .pdf-doc table { width:100%; border-collapse:collapse; }
      .pdf-doc th, .pdf-doc td { border:1px solid #999; padding:6px; }
    </style>
    <div class="pdf-doc" lang="ar">${isHTML ? markdownText : marked.parse(String(markdownText ?? ""), { breaks: true })}</div>`;
    document.body.appendChild(wrapper);

    try {
        await document.fonts.ready;

        const pdf = new jsPDF({ unit: "mm", format: "a4" });
        const margin = 15, width = 180, bottom = 282, gap = 3;
        let y = margin;

        // كل فقرة/عنوان/جدول بيتصور لوحده عشان السطور متتقطعش بين الصفحات
        for (const block of wrapper.querySelector(".pdf-doc").children) {
            if (!block.offsetHeight) continue;
            const canvas = await toCanvas(block, { pixelRatio: 3, backgroundColor: "#fff" });
            const pxPerMm = canvas.width / width;
            const fullHeight = canvas.height / pxPerMm;

            if (y + fullHeight > bottom && y > margin) {
                pdf.addPage();
                y = margin;
            }

            // لو العنصر أطول من صفحة كاملة بيتقسم
            let offset = 0;
            while (offset < canvas.height) {
                const part = document.createElement("canvas");
                part.width = canvas.width;
                part.height = Math.min(canvas.height - offset, Math.floor((bottom - y) * pxPerMm));
                part.getContext("2d").drawImage(canvas, 0, -offset);

                const h = part.height / pxPerMm;
                pdf.addImage(part.toDataURL("image/png"), "PNG", margin, y, width, h, undefined, "FAST");
                offset += part.height;
                y += h;

                if (offset < canvas.height) {
                    pdf.addPage();
                    y = margin;
                }
            }
            y += gap;
        }

        pdf.save(fileName);
    } finally {
        wrapper.remove();
    }
}
