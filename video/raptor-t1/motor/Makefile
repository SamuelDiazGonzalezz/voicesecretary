# Trazador y generador de piezas. SDK: Embree 4.3.3 e ISPC 1.25.3 en sdk/ (ver ../scripts/sdk.sh).
EMB=sdk/embree
ISPC=sdk/ispc/bin/ispc
CXX=g++
CF=-O3 -march=native -ffast-math -std=c++20 -I$(EMB)/include -I. -Wno-unused-result
all: bin/trazador bin/trazador64
obj/trazador.o obj/trazador_ispc.h: trazador.ispc
	$(ISPC) trazador.ispc -o obj/trazador.o -h obj/trazador_ispc.h -O3 --target=avx512skx-x16 --opt=fast-math --math-lib=fast -I$(EMB)/include --pic --addressing=32 --woff
bin/trazador: trazador.cpp obj/trazador.o malla.h
	$(CXX) $(CF) trazador.cpp obj/trazador.o -o bin/trazador -L$(EMB)/lib -lembree4 -ltbb -lpthread -Wl,-rpath,'$$ORIGIN/../sdk/embree/lib'
obj/64/trazador.o obj/64/trazador_ispc.h: trazador.ispc
	mkdir -p obj/64
	$(ISPC) trazador.ispc -DNCAP=64 -o obj/64/trazador.o -h obj/64/trazador_ispc.h -O3 --target=avx512skx-x16 --opt=fast-math --math-lib=fast -I$(EMB)/include --pic --addressing=32 --woff
bin/trazador64: trazador.cpp obj/64/trazador.o malla.h
	$(CXX) $(CF) trazador.cpp obj/64/trazador.o -o bin/trazador64 -L$(EMB)/lib -lembree4 -ltbb -lpthread -Wl,-rpath,'$$ORIGIN/../sdk/embree/lib'
PZ=$(wildcard piezas/*.cpp)
OB=$(PZ:piezas/%.cpp=obj/%.o)
obj/%.o: piezas/%.cpp $(wildcard piezas/*.h) $(wildcard piezas/*.inc) malla.h
	$(CXX) $(CF) -c $< -o $@
bin/piezas: $(OB)
	$(CXX) $(OB) -o bin/piezas -lpthread
obj/tunel.o obj/tunel_ispc.h: tunel.ispc
	$(ISPC) tunel.ispc -o obj/tunel.o -h obj/tunel_ispc.h -O3 --target=avx512skx-x16 --opt=fast-math --pic --addressing=64 --woff

