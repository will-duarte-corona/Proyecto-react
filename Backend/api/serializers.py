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


class PushSubscriptionSerializer(serializers.Serializer):
    endpoint = serializers.URLField(max_length=2048)
    keys = serializers.DictField(child=serializers.CharField(max_length=255))

    def validate_keys(self, value):
        if not value.get("p256dh") or not value.get("auth"):
            raise serializers.ValidationError("La suscripción no incluye sus claves de cifrado.")
        return {"p256dh": value["p256dh"], "auth": value["auth"]}


class PushEndpointSerializer(serializers.Serializer):
    endpoint = serializers.URLField(max_length=2048)


class ProductoCompraSerializer(serializers.Serializer):
    nombre = serializers.CharField(max_length=160, trim_whitespace=True)

    def validate_nombre(self, value):
        if not value:
            raise serializers.ValidationError("Escribe el nombre del producto.")
        return value


class CrearFaltaSerializer(serializers.Serializer):
    usuario = serializers.ChoiceField(choices=PERSONAS_HOGAR)
    concepto = serializers.CharField(max_length=1000, trim_whitespace=True)
    foto = FotoSerializer(required=False, allow_null=True)

    def validate_concepto(self, value):
        if not value.strip():
            raise serializers.ValidationError("Escribe una descripción para la falta.")
        return value.strip()
