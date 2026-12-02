"""Hugging Face Spaces entrypoint wrapping the FastAPI app with Gradio."""

import os
import socket

# Disable Gradio's Node SSR server so it doesn't occupy port 7860
os.environ["GRADIO_SSR_MODE"] = "False"

import gradio as gr
import uvicorn

from app.main import app

try:
    import spaces

    @spaces.GPU
    def _dummy_gpu():
        return None
except ImportError:
    pass

with gr.Blocks() as demo:
    gr.Markdown("# DocMind API is running\nVisit `/api/docs` for Swagger UI.")

app = gr.mount_gradio_app(app, demo, path="/ui")


def _port_in_use(port: int) -> bool:
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


if __name__ == "__main__":
    port = int(os.getenv("GRADIO_SERVER_PORT", os.getenv("PORT", "7860")))
    if _port_in_use(port):
        port += 1
    uvicorn.run(app, host="0.0.0.0", port=port)
