import os
import google.generativeai as genai

# Fetch the API key stored in GitHub Secrets
api_key = os.environ.get("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY is not set! Please check GitHub Secrets.")

genai.configure(api_key=api_key)

# Select the Gemini model
model = genai.GenerativeModel("gemini-2.5-flash")

def analyze_stream(video_info):
    prompt = f"""
    You are an energetic gaming live stream commentator.
    Current event in the stream: {video_info}
    Generate a short, exciting, and engaging commentary based on this event.
    """
    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return f"Error: {e}"

if __name__ == "__main__":
    print("Bot started... Gemini API connected successfully!")
    sample_info = "The truck is speeding down a new highway."
    commentary = analyze_stream(sample_info)
    print("\nAI Commentary:\n", commentary)
