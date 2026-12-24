# AgroNexus AI Disease Service

Runs a genuine pretrained Hugging Face image classifier locally on CPU.

## Model

- Model: `gianlab/swin-tiny-patch4-window7-224-finetuned-plantdisease`
- Source: https://huggingface.co/gianlab/swin-tiny-patch4-window7-224-finetuned-plantdisease
- License: Apache-2.0
- Supported crops/classes: Pepper, Potato and Tomato leaf classes
- Framework: PyTorch/Swin Transformer through Transformers

The model is loaded once at service startup and cached through the local Hugging Face cache. It is a closed-set PlantVillage-compatible classifier. It is not a guaranteed diagnosis and may misclassify unrelated images.

## Start

```powershell
py -3.12 -m pip install -r ai-service/requirements.txt
cd ai-service
py -3.12 -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
