// Mode 6 preserves smooth gradients. Mode 5 can give an unrelated height
// or normal component a separate pair of endpoints and its own indices.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>

using Byte = uint8_t;
using Pixel = std::array<Byte,4>;
using Tile = std::array<Pixel,16>;

struct Block {
    uint64_t bits[2] = {};
    int at = 0;
    void put(unsigned v, int count) {
        int shift = at % 64;
        bits[at/64] |= uint64_t(v) << shift;
        if (shift + count > 64) bits[1] = v >> (64 - shift);
        at += count;
    }
};

struct Line {
    Pixel lo, hi;
    std::array<int,16> index;
    int error = 0;
    void write(Block& b, int bits) const {
        for (int i=0; i<16; ++i) b.put(index[i], bits - (i==0));
    }
};

template<int start, int end, int bits>
Line fit(const Tile& tile) {
    constexpr int steps = (1<<bits) - 1;
    constexpr int weights[] = {0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64};
    // The most dispersed channel gives a first assignment. Refit both
    // endpoints by least squares before projecting in all channels.
    int channel=start, span=-1, low=0;
    for (int c=start; c<end; c++) {
        int a=255, b=0;
        for (auto p:tile) {
            a=std::min(a,int(p[c]));
            b=std::max(b,int(p[c]));
        }
        if (b-a>span) { channel=c; low=a; span=b-a; }
    }
    float sum[4]={}, cross[4]={}, t=0, tt=0;
    for (auto p:tile) {
        float u=p[channel]-low;
        t+=u;
        tt+=u*u;
        for (int c=start; c<end; c++) { sum[c]+=p[c]; cross[c]+=u*p[c]; }
    }
    Line line{};
    float inv=span ? 1.f/(16*tt-t*t) : 0.f;
    for (int c=start; c<end; ++c) {
        float slope=(16*cross[c]-t*sum[c])*inv;
        float base=(sum[c]-slope*t)/16;
        line.lo[c]=std::clamp(int(base+.5f),0,255);
        line.hi[c]=std::clamp(int(base+span*slope+.5f),0,255);
    }
    for (Pixel* p:{&line.lo,&line.hi}) {
        if constexpr (bits==4) {
            // Each endpoint has just one shared low bit.
            int parity=(((*p)[0]&1)+((*p)[1]&1)+((*p)[2]&1)+((*p)[3]&1))>=2;
            for (auto& v:*p) v=(v&254)|parity;
        } else if constexpr (start==0) {
            for (int c=0; c<3; ++c) (*p)[c]=((*p)[c]&254)|((*p)[c]>>7);
        }
    }
    int length2=0;
    for (int c=start;c<end;c++) {
        int d=line.hi[c]-line.lo[c];
        length2+=d*d;
    }
    float scale=float(steps)/std::max(1,length2);
    for (int i=0;i<16;i++) {
        int dot=0;
        for (int c=start;c<end;c++) dot+=(tile[i][c]-line.lo[c])*(line.hi[c]-line.lo[c]);
        int k=std::clamp(int(dot*scale+.5f),0,steps);
        line.index[i]=k;
        int w=weights[k*(15/steps)];
        for (int c=start;c<end;c++) {
            int d=tile[i][c]-(((64-w)*line.lo[c]+w*line.hi[c]+32)>>6);
            line.error+=d*d;
        }
    }
    // The first index omits its high bit.
    if (line.index[0]>steps/2) {
        std::swap(line.lo,line.hi);
        for (int& i:line.index) i=steps-i;
    }
    return line;
}

Block encode(Tile& tile, bool relief) {
    auto joint=fit<0,4,4>(tile);
    // Separate the steeper of the two tangent axes on relief maps.
    int rotation=0;
    if (relief) {
        rotation=std::abs(joint.hi[0]-joint.lo[0])>std::abs(joint.hi[1]-joint.lo[1]) ? 1 : 2;
        for (auto& p:tile) std::swap(p[3],p[rotation-1]);
    }
    auto rgb=fit<0,3,2>(tile), alpha=fit<3,4,2>(tile);
    Block b;
    if (joint.error<=rgb.error+alpha.error) {
        b.put(64,7);
        for (int c=0;c<4;c++) {
            b.put(joint.lo[c]>>1,7);
            b.put(joint.hi[c]>>1,7);
        }
        b.put(joint.lo[0]&1,1);
        b.put(joint.hi[0]&1,1);
        joint.write(b,4);
    } else {
        b.put(32,6);
        b.put(rotation,2);
        for (int c=0;c<3;c++) {
            b.put(rgb.lo[c]>>1,7);
            b.put(rgb.hi[c]>>1,7);
        }
        b.put(alpha.lo[3],8);
        b.put(alpha.hi[3],8);
        rgb.write(b,2);
        alpha.write(b,2);
    }
    return b;
}

int main(int, char** argv) {
    const int side=std::atoi(argv[1]);
    std::vector<Pixel> pixels(side*side);
    for (int map=0;map<2;map++) {
        for (int n=side;n;n/=2) {
            if (std::fread(pixels.data(),sizeof(Pixel),n*n,stdin)!=size_t(n*n)) return 1;
            for (int y=0;y<n;y+=4) for (int x=0;x<n;x+=4) {
                Tile tile;
                for (int i=0;i<16;i++) tile[i]=pixels[((y+i/4)%n)*n+(x+i%4)%n];
                Block block=encode(tile,map==1);
                std::fwrite(block.bits,sizeof(block.bits),1,stdout);
            }
        }
    }
}
