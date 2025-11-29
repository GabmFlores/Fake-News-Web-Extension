from transformers import AutoTokenizer, AutoModelForSequenceClassification
from optimum.onnxruntime import ORTModelForSequenceClassification
import json

model_id = "renshhhh/roberta-fnf-taglish-v1"
output_dir = "./onnx-model"

print(f"Loading and converting model: {model_id}")

# Export to ONNX
model = ORTModelForSequenceClassification.from_pretrained(
    model_id, 
    export=True
)
tokenizer = AutoTokenizer.from_pretrained(model_id)

# Save model and tokenizer
model.save_pretrained(output_dir)
tokenizer.save_pretrained(output_dir)

# Fix tokenizer.json for @xenova/transformers compatibility
tokenizer_path = f"{output_dir}/tokenizer.json"
with open(tokenizer_path, 'r') as f:
    tokenizer_data = json.load(f)

# Ensure merges are strings
if 'model' in tokenizer_data and 'merges' in tokenizer_data['model']:
    merges = tokenizer_data['model']['merges']
    if isinstance(merges, list) and len(merges) > 0:
        # Convert to strings if they're not already
        tokenizer_data['model']['merges'] = [
            f"{m[0]} {m[1]}" if isinstance(m, list) else str(m) 
            for m in merges
        ]
    
with open(tokenizer_path, 'w') as f:
    json.dump(tokenizer_data, f, indent=2)

print(f"✅ Model successfully exported to {output_dir}")
print(f"✅ Tokenizer fixed for @xenova/transformers compatibility")