import sys
from pathlib import Path
from PIL import Image

side = int(sys.argv[1])
for source in sys.argv[2:]:
    for channel, mode in [('Diffuse', 'RGB'), ('Displacement', 'L'), ('nor_gl', 'RGB'), ('Rough', 'L'), ('AO', 'L')]:
        # GL normals point along increasing V. Flip the rows, keep their green channel.
        image = Image.open(Path(source, channel + '.jpg'), formats=['JPEG']).convert(mode)
        image = image.resize((side, side)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        sys.stdout.buffer.write(image.tobytes())
