from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import ai_pipeline

app = FastAPI()

class TranscribeRequest(BaseModel):
    filepath: str
    auto_inject: bool = True

@app.post("/transcribe")
async def transcribe_route(request: TranscribeRequest):
    """Receives the audio file path, runs the pipeline, and injects text."""
    try:
        final_text = ai_pipeline.process_audio(request.filepath, request.auto_inject)
        return {"status": "success", "text": final_text}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import multiprocessing
    multiprocessing.freeze_support()
    import uvicorn
    # Run the server on localhost port 8000
    uvicorn.run(app, host="127.0.0.1", port=8000)
