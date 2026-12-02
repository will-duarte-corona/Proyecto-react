from rest_framework import serializers

USUARIOS_PERMITIDOS = ("Sergio", "Paula", "Will", "admin")
PERSONAS_HOGAR = ("Sergio", "Paula", "Will")


class CredencialesSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class CrearContrasenaSerializer(CredencialesSerializer):
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        min_length=1,
        max_length=6,
    )

    def validate_password(self, value):
        if not value.isascii() or not value.isdigit():
            raise serializers.ValidationError("El PIN debe contener solo números.")
        return value


class FotoSerializer(serializers.Serializer):
    nombre = serializers.CharField(max_length=255)
    url = serializers.CharField(max_length=5_000_000)


class CrearFaltaSerializer(serializers.Serializer):
    usuario = serializers.ChoiceField(choices=PERSONAS_HOGAR)
    concepto = serializers.CharField(max_length=1000, trim_whitespace=True)
    foto = FotoSerializer(required=False, allow_null=True)

    def validate_concepto(self, value):
        if not value.strip():
            raise serializers.ValidationError("Escribe una descripción para la falta.")
        return value.strip()
