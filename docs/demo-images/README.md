# AgroNexus disease detection samples

Images are from the public `spMohanty/PlantVillage-Dataset` sample collection. The repository's PlantVillage data is linked to the CC0/PD-style PlantVillage dataset commonly distributed for public educational use. Source: https://github.com/spMohanty/PlantVillage-Dataset

| File | Ground-truth label | Actual model result |
|---|---|---|
| tomato_healthy.jpg | Tomato healthy | Tomato healthy, 99.7168% |
| tomato_early_blight.jpg | Tomato early blight | Tomato early blight, 64.3483% |
| potato_early_blight.jpg | Potato early blight | Potato early blight, 99.6522% |
| potato_healthy.jpg | Potato healthy | Potato healthy, 95.8656% |

The model used is `gianlab/swin-tiny-patch4-window7-224-finetuned-plantdisease`, Apache-2.0. The tomato early-blight example also received Pepper bacterial spot 27.1741% and Tomato septoria leaf spot 4.7885%.
