# Generates the PoE1 act paintings of the Campaign screen with Stable Diffusion XL on the local GPU (CreativeML Open
# RAIL++-M licence: the pictures can be used freely). Setup and usage in docs/ARTES_ATOS.md.
# Usage: python dataParser/gen-act-art.py <out_dir> [<name>,<name>...] [seeds, e.g. 1,2,3]
import sys, os, torch
from diffusers import StableDiffusionXLPipeline, DPMSolverMultistepScheduler

STYLE = (
    "dark fantasy digital oil painting, grim and realistic, highly detailed matte painting, muted desaturated colours, "
    "warm sepia and ember orange light against deep brown shadows, dramatic low sun, volumetric mist, cinematic wide "
    "landscape, atmospheric perspective, painterly brush texture, masterpiece, Path of Exile style environment art. Scene: "
)
NEG = (
    "text, watermark, logo, signature, people in foreground, cartoon, anime, bright saturated colours, oversaturated, "
    "blurry, lowres, deformed, frame, border, ui"
)
SCENES = {
    "act-1": "a shipwrecked galleon broken on a grey rocky beach at dusk, the twilight strand, washed-up crates and bones, a small ruined coastal fort with wooden palisade on the cliffs, storm clouds over the sea",
    "act-2": "a dark ancient forest with a wooden bandit encampment and palisade, torches, an old stone bridge over a river, crows, thick fog between huge gnarled trees",
    "act-3": "a vast decayed imperial city of white marble domes and broken aqueducts at sunset, overgrown gardens, a tall golden-domed palace in the distance, the city of sarn",
    "act-4": "a fortified mountain town built into a cliff, mining scaffolds and rope bridges, a great aqueduct spanning a deep chasm, a faint glowing crystal vein in the mountain",
    "act-5": "a gothic holy capital city with a towering white stone cathedral and gold spires, banners of a religious order, pale cold light, ominous storm sky, oriath",
    "act-6": "a rocky volcanic coast at dusk with tribal wooden huts on stilts, a tall stone beacon lighthouse with a fire on top, dark rough sea, karui shores",
    "act-7": "a cursed swamp forest of dead twisted trees, a broken wooden bridge over black water, violet spectral light, huge spider webs between branches",
    "act-8": "a ruined marble city flooded with toxic green water, poisonous haze, both a pale sun and a moon visible in a sickly green sky, broken bath houses",
    "act-9": "an endless desert under a blazing huge sun, sand dunes, half-buried giant stone statues and ruins, a sandstorm on the horizon",
    "act-10": "a gothic cathedral city burning at night, smoke and embers rising, a colossal shadowy god-like silhouette towering behind the city",
    "epilogue": "a calm tropical shore at dawn, outrigger boats pulled onto the sand, palm trees, warm golden mist, peaceful after the battle",
}

out_dir = sys.argv[1]
names = sys.argv[2].split(",") if len(sys.argv) > 2 else list(SCENES)
seeds = [int(s) for s in sys.argv[3].split(",")] if len(sys.argv) > 3 else [1]
os.makedirs(out_dir, exist_ok=True)

pipe = StableDiffusionXLPipeline.from_pretrained(
    "stabilityai/stable-diffusion-xl-base-1.0", torch_dtype=torch.float16, variant="fp16", use_safetensors=True
).to("cuda")
pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, use_karras_sigmas=True)

for name in names:
    for seed in seeds:
        g = torch.Generator("cuda").manual_seed(seed)
        img = pipe(
            prompt=STYLE + SCENES[name], negative_prompt=NEG, width=1344, height=768,
            num_inference_steps=40, guidance_scale=6.5, generator=g,
        ).images[0]
        path = os.path.join(out_dir, f"{name}_s{seed}.png")
        img.save(path)
        print("salvo", path, flush=True)
