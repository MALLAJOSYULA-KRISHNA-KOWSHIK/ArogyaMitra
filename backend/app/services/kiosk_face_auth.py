import json
import base64
import os
import uuid
import numpy as np
import cv2
import face_recognition

# Kiosk threshold configuration. Lower is stricter. 0.55 prevents most false positives for dlib 128-d
FACE_MATCH_THRESHOLD = float(os.getenv("FACE_MATCH_THRESHOLD", "0.55"))

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads", "faces")
os.makedirs(UPLOADS_DIR, exist_ok=True)

def decode_base64_to_frame(image_base64: str) -> np.ndarray:
    """
    Decodes a base64 Data URI image into an OpenCV BGR frame.
    """
    if "," in image_base64:
        image_base64 = image_base64.split(",")[1]
        
    try:
        img_data = base64.b64decode(image_base64)
        np_arr = np.frombuffer(img_data, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise ValueError("Failed to decode image data into OpenCV frame.")
            
        return frame
    except Exception as e:
        raise ValueError(f"Invalid image format: {e}")

def generate_face_embedding(frame: np.ndarray) -> np.ndarray:
    """
    Detects a face in the OpenCV BGR frame and returns the 128-d face encoding.
    Raises ValueError if no face or multiple faces are found.
    """
    # OpenCV uses BGR, face_recognition expects RGB
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    
    # Get face encodings
    encodings = face_recognition.face_encodings(rgb_frame)
    
    if not encodings:
        raise ValueError("Face not detected. Please try again.")
        
    if len(encodings) > 1:
        raise ValueError("Please make sure only one person is visible.")
        
    return encodings[0]

def save_face_image(frame: np.ndarray, user_id: str) -> str:
    """
    Saves the original registered face image locally with a UUID filename.
    Returns the relative path string.
    """
    filename = f"user_{user_id}_{uuid.uuid4().hex[:8]}.jpg"
    filepath = os.path.join(UPLOADS_DIR, filename)
    
    # Save as JPEG
    cv2.imwrite(filepath, frame)
    
    return f"uploads/faces/{filename}"

def find_matching_user(frame: np.ndarray, active_users: list) -> dict:
    """
    Performs 1-to-N matching by comparing the live face embedding against all active users.
    Returns a dict containing verification status and matched user info.
    """
    try:
        # Extract live embedding
        live_embedding = generate_face_embedding(frame)
    except ValueError as ve:
        return {"status": "error", "message": str(ve)}
        
    best_match = None
    best_distance = 1.0

    for user in active_users:
        if not user.face_encoding:
            continue

        try:
            stored = np.array(json.loads(user.face_encoding))
            
            # Skip invalid embeddings
            if len(stored) != 128:
                continue
                
            distance = face_recognition.face_distance([stored], live_embedding)[0]
            
            if distance < best_distance:
                best_distance = distance
                best_match = user
        except Exception:
            # Skip corrupted entries safely
            continue

    match = bool(best_match and best_distance <= FACE_MATCH_THRESHOLD)

    if match and best_match:
        return {
            "status": "verified",
            "user": best_match,
            "similarity": float(1.0 - best_distance)
        }

    return {
        "status": "not_found",
        "message": "Face not recognized. Please ensure you are registered.",
        "user": None
    }
