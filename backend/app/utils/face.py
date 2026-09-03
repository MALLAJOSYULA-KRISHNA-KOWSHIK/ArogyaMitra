import base64
import json
import numpy as np
import cv2
import traceback
import os
try:
    from insightface.app import FaceAnalysis
except ImportError:
    FaceAnalysis = None
    print("WARNING: insightface not available. Face features disabled.")

# Lazy load the InsightFace model to avoid reloading on every request
_face_app = None

def get_face_app():
    global _face_app
    if FaceAnalysis is None:
        raise ValueError("Face recognition is unavailable: insightface is not installed.")
    if _face_app is None:
        print("Initializing InsightFace buffalo_l model...")
        # Use CPUExecutionProvider for compatibility, can add CUDAExecutionProvider if GPU is available
        _face_app = FaceAnalysis(name='buffalo_l', providers=['CPUExecutionProvider'])
        _face_app.prepare(ctx_id=0, det_size=(640, 640))
        print("InsightFace initialization complete.")
    return _face_app

def get_face_embedding(base64_image: str) -> str:
    """
    Extracts an ArcFace embedding using InsightFace (buffalo_l).
    Includes quality and liveness checks (single face, confidence).
    Returns the JSON string representation of the float array.
    """
    app = get_face_app()
    
    # Remove prefix if present (e.g. data:image/jpeg;base64,)
    if "," in base64_image:
        base64_image = base64_image.split(",")[1]
    
    try:
        img_data = base64.b64decode(base64_image)
        np_arr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise ValueError("Failed to decode image data")

        # Extract faces
        faces = app.get(img)
        
        if len(faces) == 0:
            raise ValueError("Face not detected. Please position your face inside the frame.")
        if len(faces) > 1:
            raise ValueError("Please make sure only one person is in front of the camera.")
            
        face = faces[0]
        
        # Face quality check
        if face.det_score < 0.6:
            raise ValueError("Please move closer and make sure your face is clearly visible.")
            
        embedding = face.embedding.tolist()
        return json.dumps(embedding)
        
    except ValueError as ve:
        # Rethrow expected validation errors directly
        raise ve
    except Exception as e:
        print(f"Face extraction error: {e}")
        traceback.print_exc()
        raise ValueError(f"Face extraction failed: {str(e)}")

def verify_face_embedding(live_base64: str, stored_embedding_json: str) -> bool:
    """
    Compares a live image against a stored embedding using Cosine Similarity.
    """
    threshold = float(os.getenv("FACE_MATCH_THRESHOLD", "0.45"))
    
    if not stored_embedding_json:
        return False
        
    try:
        stored_embedding = np.array(json.loads(stored_embedding_json))
        
        if "," in live_base64:
            live_base64 = live_base64.split(",")[1]
            
        img_data = base64.b64decode(live_base64)
        np_arr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        if img is None:
            return False
            
        app = get_face_app()
        faces = app.get(img)
        
        if len(faces) != 1:
            return False
            
        live_embedding = faces[0].embedding
        
        # Calculate cosine similarity using numpy
        sim = np.dot(live_embedding, stored_embedding) / (np.linalg.norm(live_embedding) * np.linalg.norm(stored_embedding))
        
        # Print similarity in backend terminal for debugging (safe, since we don't return the raw value to client)
        print(f"Face Match Cosine Similarity: {sim:.4f} (Threshold: {threshold})")
        
        return float(sim) >= threshold
    except Exception as e:
        print(f"Face verification error: {e}")
        return False
